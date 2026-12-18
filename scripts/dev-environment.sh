#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd -P)"
CLOUDFLARED_DIR="${HOME}/.cloudflared"

branch="$(git -C "$ROOT" branch --show-current)"
[[ -n "$branch" ]] || { printf 'Error: check out a branch before starting the dev environment.\n' >&2; exit 1; }
branch_slug="$(printf '%s' "${branch#codex/}" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
[[ -n "$branch_slug" ]] || { printf 'Error: could not derive a hostname from branch %s.\n' "$branch" >&2; exit 1; }
branch_slug="${branch_slug:0:48}"
branch_slug="${branch_slug%-}"
tunnel_name="meshvatar-$branch_slug"
hostname="$tunnel_name.rmdev.uk"
origin="https://$hostname"
STATE_DIR="$ROOT/.dev-environment/$tunnel_name"
CONFIG_FILE="$STATE_DIR/cloudflared.yml"
ENV_FILE="$STATE_DIR/environment.sh"
launch_domain="gui/$(id -u)"

usage() {
  cat <<'EOF'
Usage: ./scripts/dev-environment.sh <command>

Commands:
  start   Start the Vite web app and a Cloudflare Tunnel.
  stop    Stop this branch's Vite server and tunnel.
  status  Show the URL, local port, and process status.
  help    Show this help.

The hostname is https://meshvatar-<branch>.rmdev.uk. The script requires
cloudflared installed and authenticated, and rmdev.uk active in Cloudflare DNS.
Logs and process state are stored under the ignored .dev-environment/ directory.
EOF
}

fail() { printf 'Error: %s\n' "$*" >&2; exit 1; }
require_command() { command -v "$1" >/dev/null 2>&1 || fail "Required command '$1' is not installed."; }

pid_is_running() {
  local pid_file="$1" pid
  [[ -f "$pid_file" ]] || return 1
  pid="$(cat "$pid_file")"
  [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null
}

stop_one() {
  local label="$1" pid_file="$2" expected="$3" pid command_line attempt
  [[ -f "$pid_file" ]] || return 0
  pid="$(cat "$pid_file")"
  if [[ ! "$pid" =~ ^[0-9]+$ ]] || ! kill -0 "$pid" 2>/dev/null; then
    rm -f "$pid_file"
    return 0
  fi
  command_line="$(ps -o command= -p "$pid" 2>/dev/null || true)"
  if [[ "$command_line" != *"$expected"* ]]; then
    printf 'Leaving %s PID %s alone because it no longer matches this worktree.\n' "$label" "$pid"
    rm -f "$pid_file"
    return 0
  fi
  kill -TERM "$pid" 2>/dev/null || true
  for attempt in {1..30}; do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.2
  done
  if kill -0 "$pid" 2>/dev/null; then
    printf 'Still waiting for %s PID %s to stop.\n' "$label" "$pid"
  else
    printf 'Stopped %s.\n' "$label"
    rm -f "$pid_file"
  fi
}

stop_environment() {
  [[ -d "$STATE_DIR" ]] || { printf 'No managed dev environment is recorded for %s.\n' "$branch"; return 0; }
  if command -v launchctl >/dev/null 2>&1 && [[ "$(uname -s)" == Darwin ]]; then
    for name in tunnel vite; do
      label="com.rmdev.$tunnel_name.$name"
      if launchctl print "$launch_domain/$label" >/dev/null 2>&1; then
        launchctl bootout "$launch_domain/$label" >/dev/null 2>&1 || true
        printf 'Stopped managed %s service.\n' "$name"
      elif [[ "$name" == tunnel ]]; then
        stop_one 'Cloudflare tunnel' "$STATE_DIR/tunnel.pid" "cloudflared tunnel --config $CONFIG_FILE run $tunnel_name"
      else
        stop_one 'Vite' "$STATE_DIR/vite.pid" "$ROOT/node_modules/.bin/vite"
      fi
      rm -f "$STATE_DIR/$name.plist" "$STATE_DIR/$name.pid"
    done
  else
    stop_one 'Cloudflare tunnel' "$STATE_DIR/tunnel.pid" "cloudflared tunnel --config $CONFIG_FILE run $tunnel_name"
    stop_one 'Vite' "$STATE_DIR/vite.pid" "$ROOT/node_modules/.bin/vite"
  fi
  rm -f "$ENV_FILE" "$CONFIG_FILE"
}

port_is_free() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null | grep -q .; then
    return 1
  fi
  node - "$port" <<'NODE'
const net = require('node:net');
const port = Number(process.argv[2]);
const server = net.createServer();
server.once('error', () => process.exit(1));
server.listen(port, '127.0.0.1', () => server.close(() => process.exit(0)));
NODE
}

find_free_port() {
  local port
  for ((port=5173; port<=5272; port++)); do
    if port_is_free "$port"; then printf '%s' "$port"; return 0; fi
  done
  fail 'No available port in 5173-5272.'
}

find_tunnel_id() {
  local tunnel_json
  tunnel_json="$(cloudflared tunnel list --output json --name "$tunnel_name" 2>/dev/null || printf '[]')"
  printf '%s' "$tunnel_json" | node -e '
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", chunk => input += chunk);
process.stdin.on("end", () => {
  try {
    const tunnels = JSON.parse(input);
    const tunnel = tunnels.find(item => item.name === process.argv[1] && !item.deleted_at?.startsWith("2"));
    if (tunnel?.id) process.stdout.write(tunnel.id);
  } catch {}
});' "$tunnel_name"
}

prepare_tunnel() {
  require_command cloudflared
  mkdir -p "$CLOUDFLARED_DIR"
  if [[ ! -f "$CLOUDFLARED_DIR/cert.pem" ]]; then
    printf 'No Cloudflare CLI certificate found; opening the Cloudflare login flow…\n'
    cloudflared tunnel login
  fi

  local tunnel_id
  tunnel_id="$(find_tunnel_id)"
  if [[ -z "$tunnel_id" ]]; then
    printf 'Creating Cloudflare tunnel %s…\n' "$tunnel_name"
    cloudflared tunnel create "$tunnel_name"
    tunnel_id="$(find_tunnel_id)"
  fi
  [[ -n "$tunnel_id" ]] || fail "Could not find Cloudflare tunnel '$tunnel_name'."
  [[ -f "$CLOUDFLARED_DIR/$tunnel_id.json" ]] || fail "Missing tunnel credentials $CLOUDFLARED_DIR/$tunnel_id.json."

  cloudflared tunnel route dns --overwrite-dns "$tunnel_name" "$hostname"
  cat > "$CONFIG_FILE" <<EOF
tunnel: $tunnel_id
credentials-file: $CLOUDFLARED_DIR/$tunnel_id.json
ingress:
  - hostname: $hostname
    service: http://127.0.0.1:$VITE_PORT
  - service: http_status:404
EOF
  cloudflared tunnel --config "$CONFIG_FILE" ingress validate
}

start_background() {
  local name="$1" pid_file="$2" log_file="$3" workdir="$4" pid attempt plist label
  shift 4
  if command -v launchctl >/dev/null 2>&1 && [[ "$(uname -s)" == Darwin ]]; then
    local command_path="$1"
    if [[ "$command_path" != /* ]]; then command_path="$(command -v "$command_path")"; fi
    label="com.rmdev.$tunnel_name.$name"
    plist="$STATE_DIR/$name.plist"
    node - "$label" "$workdir" "$log_file" "$plist" "$PATH" "$command_path" "${@:2}" <<'NODE'
const fs = require('node:fs');
const [label, workdir, logPath, plistPath, path, ...command] = process.argv.slice(2);
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const string = value => `    <string>${escape(value)}</string>`;
const array = values => `  <array>\n${values.map(string).join('\n')}\n  </array>`;
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n  <key>Label</key>\n${string(label)}\n  <key>ProgramArguments</key>\n${array(command)}\n  <key>WorkingDirectory</key>\n${string(workdir)}\n  <key>StandardOutPath</key>\n${string(logPath)}\n  <key>StandardErrorPath</key>\n${string(logPath)}\n  <key>EnvironmentVariables</key>\n  <dict>\n    <key>PATH</key>\n${string(path)}\n  </dict>\n  <key>RunAtLoad</key><true/>\n  <key>KeepAlive</key><true/>\n</dict></plist>\n`;
fs.writeFileSync(plistPath, xml, { mode: 0o600 });
NODE
    if launchctl bootstrap "$launch_domain" "$plist"; then
      for attempt in {1..30}; do
        pid="$(launchctl print "$launch_domain/$label" 2>/dev/null | awk '/^[[:space:]]*pid = / {print $3; exit}')"
        if [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then
          printf '%s\n' "$pid" > "$pid_file"
          printf 'Started %s (launchd PID %s; log: %s).\n' "$name" "$pid" "$log_file"
          return 0
        fi
        sleep 0.1
      done
      printf 'Failed to start %s. Recent log output:\n' "$name" >&2
      tail -n 60 "$log_file" >&2 || true
      return 1
    fi
    printf 'launchd could not manage %s here; using a background process instead.\n' "$name"
    rm -f "$plist"
  fi
  (
    cd "$workdir"
    nohup "$@" > "$log_file" 2>&1 < /dev/null &
    printf '%s\n' "$!" > "$pid_file"
  )
  pid="$(cat "$pid_file")"
  for attempt in {1..30}; do
    if kill -0 "$pid" 2>/dev/null; then
      printf 'Started %s (PID %s; log: %s).\n' "$name" "$pid" "$log_file"
      return 0
    fi
    sleep 0.1
  done
  printf 'Failed to start %s. Recent log output:\n' "$name" >&2
  tail -n 60 "$log_file" >&2 || true
  rm -f "$pid_file"
  return 1
}

wait_for_http() {
  local url="$1" label="$2" attempt code hostname public_ip
  for attempt in {1..60}; do
    code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 3 "$url" 2>/dev/null || true)"
    # A newly created rmdev.uk record may already resolve publicly while the
    # machine's configured DNS resolver still caches NXDOMAIN. Verify the
    # HTTPS route through Cloudflare's public DNS in that case.
    if [[ "$code" != "200" && "$url" == https://* ]] && command -v dig >/dev/null 2>&1; then
      hostname="${url#https://}"
      hostname="${hostname%%/*}"
      public_ip="$(dig @1.1.1.1 +short A "$hostname" | awk '/^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/ { print; exit }')"
      if [[ -n "$public_ip" ]]; then
        code="$(curl --resolve "$hostname:443:$public_ip" -sS -o /dev/null -w '%{http_code}' --max-time 3 "$url" 2>/dev/null || true)"
      fi
    fi
    if [[ "$code" == 200 ]]; then return 0; fi
    sleep 1
  done
  printf 'The %s did not become ready. Recent log output:\n' "$label" >&2
  tail -n 60 "$STATE_DIR/${label}.log" >&2 || true
  return 1
}

start_environment() {
  require_command git
  require_command node
  require_command npm
  require_command curl
  require_command cloudflared
  stop_environment
  mkdir -p "$STATE_DIR"

  if ! node -e "require.resolve('vite', { paths: ['$ROOT'] })" >/dev/null 2>&1; then
    printf 'Installing project dependencies…\n'
    npm --prefix "$ROOT" ci
  fi

  VITE_PORT="$(find_free_port)"
  printf 'export DEV_BRANCH=%q\nexport DEV_HOSTNAME=%q\nexport DEV_ORIGIN=%q\nexport DEV_VITE_PORT=%q\n' \
    "$branch" "$hostname" "$origin" "$VITE_PORT" > "$ENV_FILE"
  # shellcheck disable=SC1090
  source "$ENV_FILE"

  prepare_tunnel
  start_background 'Vite' "$STATE_DIR/vite.pid" "$STATE_DIR/vite.log" "$ROOT" \
    "$ROOT/node_modules/.bin/vite" --host 127.0.0.1 --port "$VITE_PORT" --strictPort --bypass-lock
  start_background 'Cloudflare tunnel' "$STATE_DIR/tunnel.pid" "$STATE_DIR/tunnel.log" "$ROOT" \
    cloudflared tunnel --config "$CONFIG_FILE" run "$tunnel_name"

  wait_for_http "http://127.0.0.1:$VITE_PORT/" vite || { stop_environment; fail 'Vite did not start.'; }
  wait_for_http "$origin/" tunnel || { stop_environment; fail 'Cloudflare tunnel did not serve the app.'; }

  printf '\nDevelopment web service is ready.\nBranch:       %s\nPublic URL:   %s\nVite:         http://127.0.0.1:%s\nStop:         ./scripts/dev-environment.sh stop\nLogs:         %s/*.log\n' \
    "$branch" "$origin" "$VITE_PORT" "$STATE_DIR"
}

case "${1:-start}" in
  start) start_environment ;;
  stop) stop_environment ;;
  status)
    if [[ ! -f "$ENV_FILE" ]]; then printf 'No managed dev environment is recorded for %s.\n' "$branch"; exit 0; fi
    # shellcheck disable=SC1090
    source "$ENV_FILE"
    printf 'Branch:       %s\nPublic URL:   %s\nVite port:    %s\n' "$DEV_BRANCH" "$DEV_ORIGIN" "$DEV_VITE_PORT"
    for pair in 'Vite:vite' 'Cloudflare tunnel:tunnel'; do
      label="${pair%%:*}"; name="${pair#*:}"
      if command -v launchctl >/dev/null 2>&1 && [[ "$(uname -s)" == Darwin ]]; then
        pid="$(launchctl print "$launch_domain/com.rmdev.$tunnel_name.$name" 2>/dev/null | awk '/^[[:space:]]*pid = / {print $3; exit}' || true)"
      else
        pid=''
      fi
      if [[ ! "$pid" =~ ^[0-9]+$ ]] && pid_is_running "$STATE_DIR/$name.pid"; then
        pid="$(cat "$STATE_DIR/$name.pid")"
      fi
      if [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then
        printf '%-18s running (PID %s)\n' "$label" "$pid"
      else
        printf '%-18s stopped\n' "$label"
      fi
    done
    ;;
  help|-h|--help) usage ;;
  *) usage >&2; fail "Unknown command '${1:-}'." ;;
esac
