# Rive assets

The site includes a Rive slot (`assets/js/rive-slot.js`), but **no `.riv` file yet**.
Rive scenes are binary files authored in the [Rive editor](https://rive.app), so one
cannot be generated from HTML/CSS alone.

To add one:

1. Export your animation or state machine from Rive as a `.riv` file.
2. Drop it in this folder, e.g. `assets/rive/skitii-signal.riv`.
3. Add the Rive canvas runtime to `assets/vendor/rive.js` (and `rive.wasm`).
   For example: `npm install @rive-app/canvas` and copy `rive.js` + `rive.wasm`
   from `node_modules/@rive-app/canvas`.
4. Add a canvas anywhere in the markup:

   ```html
   <canvas
     class="rive-canvas"
     width="320"
     height="320"
     data-rive-src="assets/rive/skitii-signal.riv"
     data-rive-state-machine="State Machine 1"
   ></canvas>
   ```

The runtime is loaded lazily, only when a `data-rive-src` element scrolls into
view. Under `prefers-reduced-motion` the animation loads paused on its first
frame. If the asset or runtime is missing, the element's fallback stays visible
and nothing breaks.

Suggested use for Skitii: a small, calm signal or breathing indicator in the hero
console, or a three-state Sense → Adapt → Record loop with Rive state machines.
