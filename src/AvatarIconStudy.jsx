import { useState } from 'react';
import AvatarIconCanvas from './AvatarIconCanvas.jsx';
import { cameraPresets } from './poses/index.js';

const ICON_SIZES = [32, 48, 64, 96];
const SHAPES = [
  { id: 'circle', label: 'Circle' },
  { id: 'squircle', label: 'Rounded square' },
];
const CAMERA_VIEWS = Object.values(cameraPresets).filter((preset) => preset.id !== 'close-up');

export default function AvatarIconStudy({ recipe, paletteId }) {
  const [size, setSize] = useState(96);
  const [animated, setAnimated] = useState(true);
  const [animationStart] = useState(() => performance.now());

  return (
    <div className="icon-study">
      <header className="icon-study-heading">
        <div>
          <p className="eyebrow"><span /> PROFILE IMAGE STUDY</p>
          <h2>Compare every profile view.</h2>
          <p>The current hash appears in a shape-by-camera grid. Compare circular and rounded-square crops across four views of the same robot.</p>
        </div>
        <div className="icon-study-controls" role="group" aria-label="Icon animation">
          <span>1 hash · 8 previews</span>
          <button type="button" className={!animated ? 'is-active' : ''} aria-pressed={!animated} onClick={() => setAnimated(false)}>Still</button>
          <button type="button" className={animated ? 'is-active' : ''} aria-pressed={animated} onClick={() => setAnimated(true)}>5s face zoom</button>
        </div>
      </header>

      <section className="icon-size-study" aria-label="Avatar icon shape and camera comparison">
        <div className="icon-size-heading">
          <h3>Shape × camera view</h3>
          <span>Rows compare frame shape · columns compare camera angle</span>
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
        <div className="avatar-comparison-scroll">
          <table className="avatar-comparison-table">
            <thead>
              <tr>
                <th scope="col">FRAME SHAPE</th>
                {CAMERA_VIEWS.map((view) => <th scope="col" key={view.id}>{view.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {SHAPES.map((shape) => (
                <tr key={shape.id}>
                  <th scope="row">{shape.label}</th>
                  {CAMERA_VIEWS.map((view) => (
                    <td key={view.id}>
                      <AvatarIconCanvas
                        recipe={recipe}
                        paletteId={paletteId}
                        shape={shape.id}
                        size={size}
                        cameraView={view.id}
                        animated={animated}
                        animationStart={animationStart}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="icon-study-footnote">Every cell uses the same hash, components, palette, and preview size. Each column changes the camera; each row changes the crop shape.</p>
    </div>
  );
}
