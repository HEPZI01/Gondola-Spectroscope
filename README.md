# Gondola Spectroscope

A no-build HTML5 Canvas optics puzzle game. Drag cableways, swing gondolas, split sunlight through prisms, and tune elemental receivers in an alpine observatory.

## Run

Open `index.html` in a current desktop or mobile browser. To publish, enable GitHub Pages with **GitHub Actions** as the build source in the repository's **Settings → Pages**; the workflow deploys each push to `main`. The game uses vanilla JavaScript, CSS, Canvas 2D, and optional Web Audio; no packages, build step, external fonts, or image assets are needed.

## Controls

| Input | Action |
| --- | --- |
| Drag/click a cable | Pluck it; every third activation reverses its direction |
| Drag a gondola | Add pendulum swing |
| Drag the prism | Rotate the prism |
| Scroll over a prism | Snap-rotate the prism |
| Click/scroll the roof louver | Trim the wind vane |
| `Space` or click the shutter icon | Toggle tight beam / wide spectral fan |
| Drag a filter cartridge to the prism | Change spectral output |
| Drag a mirror | Rotate its reflective surface |
| Drag a brake lever | Store cable tension; release to launch |
| Drag/scroll a lock's vernier | Tune its acceptance window |
| Click a tripped relay | Reset its breaker |
| Scroll the scene | Zoom toward the pointer |
| Middle-drag | Pan the camera |
| Hold `Shift` or click **DRAFT** | Preview ghost rays and the next reversal |
| `Tab` or click **ARCHITECT** | Toggle level architect mode |
| `~` | Toggle live debug values |
| Click **AUDIO** | Enable/mute synthesized sound |
| Rewind slider/button | Restore one of the last 10 cable activations |

Pointer Events support mouse, trackpad, and touch. Browser autoplay rules require an explicit click before audio can play.

## Field studies

1. **Lower Terminal** — learn to aim the emitter and tune a first lock.
2. **Switchback Crossing** — use the third activation to reverse the conveyor.
3. **Ridgeline Gale** — work with stronger crosswinds and roof louvers.
4. **Tri-Prism Relay** — combine spectral filters, mirrors, and multiple locks.
5. **Observatory Summit** — synchronize three elemental receivers.

Choose a study from the title map or the level selector. Use Architect mode to place towers, cables, emitters, locks, and mirrors or edit receiver absorption bands.

## Project files

- `index.html` — accessible game shell, title map, and HUD controls.
- `style.css` — responsive layout and interface styling.
- `script.js` — canvas renderer, game entities, physics, raycasting, input, audio, levels, and rewind.
