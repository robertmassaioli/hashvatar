import AvatarIconCanvas from './AvatarIconCanvas';
import { poses } from './poses/index';
import type { AvatarRecipe } from './ui-types';

interface PoseStudyProps {
  recipe: AvatarRecipe | null;
  paletteId: string;
}

export default function PoseStudy({ recipe, paletteId }: PoseStudyProps) {
  const previewStart = performance.now();

  return (
    <div className="pose-study">
      <header className="pose-study-heading">
        <div>
          <p className="eyebrow"><span /> POCKET PAL POSES</p>
          <h2>One avatar, four personalities.</h2>
          <p>Compare every pose using the current hash, components, and palette as each avatar orbits.</p>
        </div>
        <span className="pose-study-hash">{recipe ? `${recipe.hash.slice(0, 12)}…` : 'Enter a valid hash to preview poses'}</span>
      </header>

      <div className="pose-card-grid" aria-label="Previews of every Pocket Pal pose">
        {Object.values(poses).map((pose) => (
          <article className="pose-card" key={pose.id}>
            <AvatarIconCanvas
              recipe={recipe}
              paletteId={paletteId}
              shape="squircle"
              size={256}
              cameraView="front"
              animationMode="full-orbit"
              animationStart={previewStart}
              poseId={pose.id}
            />
            <div className="pose-card-copy">
              <h3>{pose.label}</h3>
              <p>{pose.description}</p>
              <code>{pose.id}</code>
            </div>
          </article>
        ))}
      </div>

      <p className="pose-study-note">The previews apply the pose catalog’s transforms at the grouped body, arm, leg, and head pivots. The main avatar viewer remains in its authored standing pose.</p>
    </div>
  );
}
