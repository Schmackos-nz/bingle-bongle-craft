# Bingle Bongle Craft

A voxel survival and building game that runs in the browser. Play it at https://schmackos-nz.github.io/bingle-bongle-craft/ or open `index.html`.

- **Any shape, not just cubes.** Every metre is 8×8×8 voxels. Place any material as 30+ shapes from ⅛ m to 5 m, sculpt your own, and fill the leftover gaps flush with another material.
- **Magical Dust.** Torches, repeaters, comparators, observers, pistons, hoppers, rails and the rest.
- **Rock to 3D printer.** Oil shale → refinery → fuel + sludge → plastic pellets → filament → printed tools, weapons, furniture and a car. Fuel runs the generator and the car. Dust reactors come later.
- **Doom Goats.** They chant. Run.

- **Guns.** Rare in chests, or made at a table or on the 3D printer. Ammo is charcoal, sulphur and copper.
- **Smoothing.** The Smoothing bar in the pause menu goes from 0 (bricks) through 100 (rounded) to 200 (rounder still). Building still works in blocks.
- **EMP.** Planes pass over every few minutes. Look at one and use an EMP (crafted, or found in chests) to bring it down.
- **Plane crashes.** Rarely, and never twice within 30 game days, a plane full of bonglers comes down nearby. Bags, seats, engines and hull can be salvaged.
- **Friends.** Pause and choose Invite friends for a link. Up to 7 people join from their browsers.

Press H in the game for the handbook and controls.

## Working on it

```
npm install
npm run build    # bundles src/ into index.html
npm test         # signals, machines, world and survival progression, no browser
npm run smoke    # drives the built page in headless Chrome, muted; screenshots go to shots/
```

`src/blocks.js` holds every block. Ids 1 to 254 are materials that take any shape; 256 and up are models. `src/logic.js` holds dust signals and electricity. `src/smooth.js` builds the rounded look and `src/crash.js` the wreck. `src/net.js` is multiplayer: the host's browser runs the world and friends connect to it over WebRTC (PeerJS's free service introduces them). Pages serves `index.html` from `main`, so rebuild before pushing.
