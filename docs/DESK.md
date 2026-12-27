# The desk

`assets/desk/desk.js` runs the desk and always works. `assets/desk3d.js` is the optional WebGL scene.

## How it loads

1. The poster (`assets/desk/poster-*.webp`, a render of the scene) shows at first paint, with the live OS pinned onto its monitor.
2. `desk.js` imports `desk3d.js`. When its shaders and textures are ready the canvas fades in over the poster, on the same framing, and the camera moves in.
3. If anything fails (no WebGL 2, blocked file, software renderer, lost context, or too slow even on Low) the poster stays and everything remains clickable. There is no timeout.

The old version started a 7 second timer. If three.js had not arrived from the CDN by then, the 3D scene was cancelled for good and the flat CSS desk was shown.

Phones, small touch tablets and Save-Data visitors keep the poster on Automatic. Picking a quality in Settings turns the 3D scene on there too.

## Quality

Saved in `osQuality`: `auto`, `low`, `medium`, `high`, `ultra`. Automatic starts at High and steps down when the average frame takes longer than 20 ms, or back to the poster if Low is still slower than 45 ms. Levels are in `LEVELS` in `desk3d.js`. `window.__desk.info` shows the current level and frame time.

Shadows are drawn once, not per frame. If you add something that moves and casts a shadow, set `renderer.shadowMap.needsUpdate`.

## Framing

`VIEWS` in `desk.js` holds the cameras for landscape and portrait. Each is composed for one aspect ratio and cropped like `object-fit: cover`, which is why poster and scene match on every screen. `MON` is the monitor's size and place, used by both files.

After changing `VIEWS`, `MON` or how the scene looks, render the posters again:

```
python -m http.server 4173
npm i --no-save playwright sharp
npx playwright install chromium
node assets/desk/export-poster.mjs
```
