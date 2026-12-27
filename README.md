# farm-fp

A first-person farm prototype for the browser. Walk around a small farm, pick clover, carry it in view, and feed the cow.

Built with **Vite + React 19 + Three.js**. Everything in the scene is made from primitives, so there are no asset packs, downloads, or licences to manage before the first run.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

Production build and local preview:

```bash
npm run build
npm run preview      # http://localhost:4173
```

## Controls

| | Desktop | Phone |
|---|---|---|
| Move | WASD or arrow keys | Left joystick |
| Look | Mouse (click the canvas to lock the pointer) | Drag anywhere on the right side of the screen |
| Run | Shift | Push the joystick to the edge |
| Interact | E | The green "الم" button |

## What works in this slice

- First-person controller with pointer lock, head bob, and simple collision (barn, silo, cow, world bounds).
- Touch controls: on-screen joystick for movement, drag to look, a large interact button.
- A small farm: ground, dirt paths, barn with a gable roof and door, silo, hay bales, fences, trees, rocks.
- A clover patch on soil. Walk up to a tuft, press E, and the tuft disappears from the ground and appears in your hand at the bottom of the view. Tufts grow back after 5 seconds.
- A cow with a head that turns toward you when you are close. Carry clover to it, press E, and the cow dips its head, chews, and hearts float up. The HUD counter goes up by one.
- HUD: crosshair, carried-item badge, cow-fed counter, contextual prompt, desktop key hints, mobile controls.

## What is stubbed or not in yet

- **No persistence.** Fed count resets on reload. Nothing is saved.
- **No audio.** No chewing, footsteps, or moo.
- **No inventory, building, economy, or online play.** The cow eats any clover you bring; there is nothing to unlock.
- **No real collision mesh.** Collision is a handful of axis-aligned boxes and one circle.
- **No animation rig.** The cow's head and tail are transformed directly; there is no skinned animation or walk cycle.
- **No asset pipeline.** Models are primitives built in code; swapping in CC0 low-poly models (Kenney, Quaternius) is the next step if the feel is right.
- **No tests.** `window.__farm.debug()` and `window.__farm.teleport(x, z, yaw)` exist for scripted checks.

## Code map

```
src/
  main.jsx              React entry
  App.jsx               HUD, touch controls, start overlay; mounts the game
  index.css             HUD and control styles
  game/
    Game.js             Renderer, camera, controller, interaction, game loop
    world.js            The farm: ground, barn, cow, clover patch, fences, trees
```

`FarmGame` owns the Three.js scene and exposes `start()`, `interact()`, `setJoystick(x, y)`, `dispose()`, and a `debug()` snapshot. React only renders the HUD and forwards input, so the game loop never re-renders React.

## Next steps

1. Replace the primitive cow with a CC0 low-poly model plus a walk and eat animation.
2. Give the clover a real "pick" animation and a carrying limit.
3. Add the barn interior and the mill step (carry wheat to the mill) — the next loop in the idea.
4. Sound: footstep, pick, chew, moo.
5. Save the fed count and player position in `localStorage`.
