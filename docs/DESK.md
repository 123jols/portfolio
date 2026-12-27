# The desk

| File | What it does |
| --- | --- |
| `assets/desk/desk.js` | Always runs. Poster, pinning the OS onto the monitor, what can be clicked, the "Around the desk" menu, lamp, restart, keyboard |
| `assets/desk3d.js` | The optional WebGL scene: room, lights, camera, quality levels |
| `assets/desk/props.js` | Objects on the desk and shelf, and the keyboard |
| `assets/desk/tower.js` | The PC and everything inside it |
| `assets/desk/kit.js` | Geometry helpers, materials, painted textures |

## How it loads

1. The poster (`poster-*.webp`, a render of the scene) shows at first paint, with the live OS pinned onto its monitor.
2. `desk.js` imports `desk3d.js`. When its shaders and textures are ready the canvas fades in over the poster, on the same framing, and the camera moves in.
3. If anything fails (no WebGL 2, blocked file, software renderer, lost context, or too slow even on Low) the poster stays and everything remains clickable. There is no timeout.

Phones, small touch tablets and Save-Data visitors keep the poster on Automatic. Picking a quality in Settings turns the 3D scene on there too. In poster mode the lamp and the PC close-up are two more renders (`-off`, `-pc`), loaded when they are first used.

Shaders are compiled in the background, one group at a time, before the first frame (`compile` in `desk3d.js`). A light must be a direct child of the scene: three.js counts it twice when it sits inside a group that is compiled on its own, and the first frame then compiles everything again.

## Things on the desk

- `PLACES` in `desk.js`: where each object stands, per view. Leave one out and it is not in that view.
- `BOXES`: what the pointer can hit, in the object's own space. `__desk.stats().boxes` measures them.
- `ITEMS`: the label and the action. The menu is built from this list, so everything stays reachable by keyboard and touch.

Hovering shows one small label and moves a light (`cue`) to the object. Clicking calls `__desk.enter({ open })`, see [ARCHITECTURE.md](ARCHITECTURE.md). The PC opens a close-up with its own part names (`parts` in `tower.js`), and Escape goes back. The lamp is remembered in `deskLamp`. `__desk.setLamp(on)` and `__desk.restart()` do the same from code.

## Quality

Saved in `osQuality`: `auto`, `low`, `medium`, `high`, `ultra`. Automatic starts at High and steps down when the average frame takes longer than 20 ms, or back to the poster if Low is still slower than 45 ms. It also limits how many pixels are drawn, so a large monitor does not cost more. Levels are in `LEVELS`. `window.__desk.info` shows the current level and frame time.

Shadows are drawn once, not per frame. If you add something that moves and casts a shadow, set `renderer.shadowMap.needsUpdate`. When nobody touches anything the scene runs at 30 frames a second, with reduced motion it only draws on a change, and inside the OS or in a hidden tab it stops. Things that never move are merged per material with `K.bake`. Set `userData.keep` on a mesh that must stay separate.

## Framing

`VIEWS` in `desk.js` holds the cameras for landscape and portrait. Each is composed for one aspect ratio and cropped like `object-fit: cover`, which is why poster and scene match on every screen. `MON` is the monitor's size and place, used by both files.

After changing `VIEWS`, `PLACES`, `MON` or how the scene looks, render the posters and the share image again:

```
python -m http.server 4173
npm i --no-save playwright sharp
npx playwright install chromium
node assets/desk/export-poster.mjs
```
