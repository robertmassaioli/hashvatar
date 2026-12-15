import { useState } from 'react';
import AvatarIconCanvas from './AvatarIconCanvas.jsx';

const ICON_SIZES = [32, 48, 64, 96];

export default function AvatarIconStudy({ recipe, paletteId }) {
  const [size, setSize] = useState(96);
  const [animated, setAnimated] = useState(true);
  const [animationStart] = useState(() => performance.now());

  return (
    <div className="icon-study">
      <header className="icon-study-heading">
        <div>
          <p className="eyebrow"><span /> PROFILE IMAGE STUDY</p>
          <h2>One avatar, live in Three.js.</h2>
          <p>The current hash is rendered in 3D in both icon shapes. The camera smoothly zooms to the face, then returns to the full avatar every five seconds.</p>
        </div>
        <div className="icon-study-controls" role="group" aria-label="Icon animation">
          <span>1 live avatar</span>
          <button type="button" className={!animated ? 'is-active' : ''} aria-pressed={!animated} onClick={() => setAnimated(false)}>Still</button>
          <button type="button" className={animated ? 'is-active' : ''} aria-pressed={animated} onClick={() => setAnimated(true)}>5s face zoom</button>
        </div>
      </header>

      <section className="icon-size-study" aria-label="Avatar icon size examples">
        <div className="icon-size-heading">
          <h3>Preview size</h3>
          <span>Rendered at high pixel density · camera zoom stays sharp</span>
        </div>
        <div className="icon-size-options" role="group" aria-label="Choose avatar icon size">
          {ICON_SIZES.map((iconSize) => (
            <button
              type="button"
              key={iconSize}
              className={size === iconSize ? 'is-active' : ''}
              aria-pressed={size === iconSize}
              onClick={() => setSize(iconSize)}
            >
              {iconSize}px
            </button>
          ))}
        </div>
        <div className="live-icon-cards">
          {['circle', 'squircle'].map((shape) => (
            <figure className="live-icon-card" key={shape}>
              <AvatarIconCanvas
                recipe={recipe}
                paletteId={paletteId}
                shape={shape}
                size={size}
                animated={animated}
                animationStart={animationStart}
              />
              <figcaption>
                <strong>{shape === 'circle' ? 'Circle' : 'Rounded square'}</strong>
                <span>{size} × {size}px</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <p className="icon-study-footnote">Both previews share the same hash, components, and palette. Only the frame shape changes.</p>
    </div>
  );
}
