# TokenFall

An HD-2D pixel-art game set in the Calfus offices, for learning AI literacy. Plain HTML + JavaScript, rendered with [Three.js](https://threejs.org/) r128 (loaded from a CDN). No build step.

## Run it

```
npm run dev
```

(That runs `tools/dev-server.py`, a plain Python file server that tells the browser not to cache, so a normal refresh always shows your latest edits; there are no dependencies to install.)

Then open http://127.0.0.1:8765/. Opening `index.html` directly from disk works too.

Handy URL options: `?zone=lab` (or `pune`, `abz`, `bridge`, `airport`, `airport1` (the airport's 1st floor, the Sky Lounge), `us`, `blr` (the Bengaluru office), `archive` (the airport's baggage hall), `kitchen`) starts in an area and skips the launcher, `?at=x,z` starts at a position, `?board=sample` fills the leaderboard with sample rows, `?intro` replays TOKEN-1's first-meeting intro even after you joined, `?names=offline` / `?names=slow` show the username screen's "can't reach the server" and checking states. `?q=0|2|3` forces the graphics tier for a visit (Low, Medium, High; the Graphics setting in Settings is the saved choice).

Every `npm run dev` start is a fresh game: the first page load after a restart clears saved progress (TOKEN-1, parts, Glitch Log, minigame progress and tips) and shows the title screen again; refreshes during the same run keep progress, and settings (sound, music, large text, daylight) always stay. Other ways of serving the page never clear anything.

## Layout

```
index.html          page shell: HUD markup and the script list (load order matters)
css/game.css        HUD and UI styles
music/              background tracks (royalty-free); music.js TRACKS maps zones to them
css/token1.css      TOKEN-1 portrait, accuracy ring, speech bubble, cards and toasts
launcher/           start screen (retro PC → menu), then the character pick, then the username (username-screen.js: checks as you type; taken names
                    get three free suggestions). username-service.js is the one seam to the back end: check() and claim() are a stand-in
                    today, swap in real requests that answer the same shapes. start.js holds the game until all three, ?zone= / ?at= skip them.
                    No loading screen anywhere in it: each screen fades in over the last, and the username's welcome card fades straight onto
                    the running game (the world, the crowd, the boot hooks and the lobby's shaders are all done behind the menus, main.js)
js/game/            the game, one file per system (classic scripts sharing one global scope)
  setup.js            renderer, scene, camera views, seeded random; the quality tier and the Graphics setting (Low / Medium / High, in
                      Settings; Medium is today's look, High adds the textured greenery; a change reloads the page where you stand)
  textures.js         pixel-art canvas textures
  geometry.js         mesh helpers + world registries (colliders, walkable areas, interactables, portals, lights)
  props.js            trees, bushes, lamps, park benches (iron frames, slatted seat and back), signs, pots
  buildings.js        lobby buildings, gates, the ABZ tower, bikes, street lights
  crescent-bay.js     Calfus at 35 Crescent Bay, Balewadi, measured off the team's photos: the glass front on its 1.24 m module, the stack parkers, the EV bay, the lobby and lift (up to the HQ floor), the gates, the two-wheeler row, the service alley
  portals.js          water and the teleporter pads
  river.js            the lobby river: flowing water shader, leaves, fish shadows, ten kinds of leaping fish, the waterfall off the island (tested: river-tests.js)
  arch-bridge.js      the stone footbridge over the river, paved with the road's own stones
  lobby-village.js    the lobby: a village of homes, plaza, roads, river, pond, the minigame lawn; warm path lights with soft pools on the roads
  station.js          the railway station north of the river: platform, station house, footbridge, the Bengaluru Express (a steam locomotive and four coaches: board it to travel); its wheels and rods turn as it pulls away
  village-ai.js       AI set pieces: TOKEN-1's body, neural-net sculpture, ticker, model servers, art wall, robot dog
  game-events.js      minigame start / answer / end, re-fired as TokenFall.on('game')
  token1.js           TOKEN-1: waits by the spawn until you accept its mission, then follows you; accuracy meter
                      (right +3, wrong -2) is the final score, saved in the browser
  token1-meter.js     the accuracy meter, its five repair stages and save/load (pure, tested)
  token1-follow.js    follow steering: slot behind the hero, wall sliding, snap when far or stuck, small while walking (pure, tested)
  music.js            background music: per-zone track (default everywhere for now), ducked in minigames, N toggles (M opens the lobby map)
  token1-lines.js     TOKEN-1's script: first-meeting dialogue, mission card, per-game how-to and its wrong "tips" (tested)
  token1-ui.js        TOKEN-1's HUD portrait, speech bubble, welcome/help cards, result toasts, fly-off to the HUD
  village-robots.js   robot arm, barista, chess table, sweeper, parcel lockers
  leaderboard.js      most-correct-answers board; games report through TokenFall.leaderboard.set
  areas.js            AREAS registry + placeholder shell
  office-kit.js       shared office pieces: desks, meeting rooms, sofas, garlands, faders
  office-hq.js        Calfus HQ office (zone "lab")
  office-abz.js       ABZ office (zone "abz"), 15th floor
  build-areas.js      builds the HQ and ABZ offices, the airport, the US office, then Pune
  airport.js          Pune Airport (lobby's west gate): check-in, departures board, Gate 7 to the US office
  airport-upper.js    the airport's 1st floor (zone "airport1"), 8 m up: on the ground floor's left, two escalators with moving steps (keep left:
                      the up one is the south one) and a glass lift that rises in its shaft and lets you out onto a bridge into the 1st floor;
                      no cover or title card on either, the zone changes quietly halfway. The Sky Lounge (club chairs you sit in to watch the
                      apron, buffet, café tables), Gate 12 to Bengaluru (lands at the Bengaluru office), the pier of parked jets seen from up there;
                      every airport sign is one family (apSign in airport.js): an icon tile and a short word, sized so nothing is cut off
  airport-apron.js    the view through the glass: our plane at Gate 7, the open stands across the apron, planes that push back, taxi past the
                      window, take off and land, the circuit plane. No moving plane passes through anything: the stands are spaced so no two
                      wings overlap, the taxiway (AP_TW) runs halfway between the tails on either side, the vehicles and signs stand beyond
                      the wingtips. Nothing tall stands between the windows and the runways: no hangar (it stood where the planes climb out)
                      and no concourse behind the stands (it hid the takeoff rolls and landings)
  airport-sky.js      the far view from both airport floors: rows of trees over fields, the city (windows lit after dusk, red lights blinking on
                      the towers), green hills with Parvati's temple, the flat-topped Sahyadri with Sinhagad's mast, and the puffy clouds, all
                      hazed in the mood's colours. A background like the sky dome: drawn first round the camera, then the depth is cleared, so
                      the jets, the planes on the runway and everything else always pass in front of it
  office-us.js        Calfus US office, Pleasanton: window desks, logo wall, ping-pong, kitchen, meeting rooms
  office-blr.js       Calfus Bengaluru office (zone "blr", by train from the lobby or the flight from Gate 12): desk pods, Cubbon and Lalbagh rooms, filter coffee, the mural
  blr-leave.js        leaving the Bengaluru office: two illustrated tickets, the flight to Pune Airport (Gate 7 goes on to the US) or the train to the lobby
  city.js             city pieces: apartments, bus stop, traffic lanes and signals. Cars wait at painted stop lines a metre short of the
                      zebras, give way to anyone on a zebra, stop for anyone on foot in their lane (far enough ahead to stop at their
                      speed), never queue across a junction or a crossing (keep-clear), and the lights
                      have an all-red between phases; each signal head faces its traffic, glows when lit (a halo from in front, a faint
                      glow from the side), brighter after dusk
  pune.js             Pune: main road, the park, ABZ, khau galli, bike taxi (Crescent Bay itself: crescent-bay.js). Street walkers cross
                      only on zebras, waiting at the kerb for their red; the NPCs wandering the footpaths never step onto a carriageway
                      (NPC_NOGO); Prakrit's bike taxi stops at reds and zebras and for anyone on foot ahead, and its card no
                      longer flickers, bounces or trails a frame. The fuel station has a branded canopy, light panels and detailed pumps
  pune-city.js        Pune's streets round the main road (laid out after the real Balewadi–Baner stretch, squeezed): a compact
                      walkable patch from the Bakarwadi corner to the 135 street, a block deep either side, inside a compound wall
                      with metro-works barricades on every road out. Three north-south streets with kerbs, brick footpaths and
                      zebras; housing societies (gate, watchman, garden), an Irani café, a sweet shop, the Sunday mandai, Puneri
                      patya (blunt shop signs) all over, and quiet corners kept for Easter eggs (PUNE_EGGS)
  pune-heritage.js    Shaniwar Wada's Delhi Darwaza (eight-sided bastions, gallery, nagarkhana) and the Hazari Karanje garden
  effects.js          static batching, ambient life, dust, sun/sky
  greenery.js         High only: leafy bushes and tree canopies (leaf cards painted on a canvas atlas, lit like the blobs they replace),
                      lawns of real grass (grass.glb's sculpted patch, simplified to ~1,100 triangles by tools/grass-pack.mjs, planted about two a
                      square metre within 22 m of the camera, swaying, coloured by the lawn itself, folding flat at paths) over a lawn floor
                      textured with the same patch seen from above, the minigame lawn included (all but Spot Shot's deck), and potted plants and window boxes that differ by place
                      (the lobby's terracotta and cottage flowers, Pune's glazed pots and snake plants, the offices' ferns)
  grounding.js        contact shadows: a soft shade under everything that stands on a floor, so nothing looks like it floats
  characters.js       hero and NPC sprites, wandering (kept inside NPC_BOUNDS and out of a zone's NPC_NOGO); everyone slides along
                      what they walk into, round a table, trunk or post and round a box's corner, instead of stopping dead
  ui.js               chat, dialogue, banners, keyboard
  world-map.js        the lobby's illustrated isometric picture, now only on the map board in the lobby (boardArt); M opens zone-maps.js's map. (Its old card logic: the airport and Pune through
                      their portals; the Bengaluru Express card runs you to the train and rides it to the office). The board shows the same island
  zone-maps.js        the map of wherever you are (M), straight down like the minimap: the lobby (every paving stone from paving-layout.js, the river, pond
                      and fountain painted in), Pune's street with Calfus HQ and ABZ and the distance between them,
                      Calfus HQ's three floors side by side, the airport's two floors (tabs), the ABZ, Bengaluru and US offices, the carriage. Drawn
                      from the place as built: before the static batch merges them (main.js), every mesh's footprint, height and colour is kept, and a
                      map paints them from straight above with soft shadows (pitched roofs get a ridge), cut at hip height indoors; names, exits and "you are here" come from
                      INTER and PORTALS, only the places worth going to. One click marks a place (a gold flag; the minimap draws a gold route to it, beside the
                      mission's pink one, through lifts and portals if it is on another floor), a second click on it takes it off, a double click runs you there
                      (walk-to.js walkStartAt; a portal is walked into, never jumped to). The sea under every map drifts and the floors bob on it. Also the minimap (bottom left): the place around you north up, and a pink
                      route to the next unfinished mission (the step in this place: the mission, or the lift / portal / gate toward it; a pink
                      disc says a floor up or down). A click opens the map
  post.js             tilt-shift, bloom, colour grade
  loop.js             zones and travel, camera, frame loop
  transit.js          the trip covers: the iris closes onto the hero's face and opens from it (followed every frame as the camera moves),
                      lift doors, the train's rush, the carriage door
  main.js             window.TokenFall API for modules, then boot
js/bridge/          The Glass Bridge minigame (plugs in through window.TokenFall)
js/carrom-*.js      House Rules Carrom (HQ carrom table)
js/jenga-*.js       Token Tower (lobby, by Home)
js/gallery-*.js     Spot Shot (lobby, by Home)
js/kitchen-*.js     Token Brew Kitchen (Token Brew's staff door: 5 orders, 3 taps each: pick the pot, add only what is needed, serve.
                    Add or change questions in js/kitchen-orders.js; `node js/kitchen-orders.js` checks the bank)
                    every minigame's tests: npm test
launcher/           the retro-PC start screen
js/sprites/         sprite player + Aditya's sheet
assets/             source sprite sheet
old/                earlier prototypes, not used
tools/              dev-server.py; bridge-patch.js and carrom-patch.js (historical records of the lobby.html integrations)
```

Files in `js/game/` see each other's functions and constants directly, so a new file only needs a `<script>` tag in `index.html` after the files it uses.

## Credits

- The High tier's lawn grass is "Grass" by [MauroGonzalezA](https://sketchfab.com/MauroGonzalezA), from [Sketchfab](https://sketchfab.com/3d-models/grass-4b800e07ea3543e3870ad5e53b39d825), licensed [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Changed for the game: simplified and baked by `tools/grass-pack.mjs` into `js/models/grass-tex.js` (the patch's geometry, and a top-down picture of it for the lawn floor), recoloured in the game by each lawn's own colour. The original is `grass.glb`.
- The station's locomotive is "Hogwarts Express - Locomotive" by [Nathaniel Onandia](https://sketchfab.com/nathanielonandia), from [Sketchfab](https://sketchfab.com/3d-models/hogwarts-express-locomotive-373a1594ecd24ee59f4517cb2d5a7b96), licensed [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Changed for the game: compressed by `tools/train-pack.mjs` (meshes joined, textures shrunk to WebP) into `assets/models/train-loco.glb`, recoloured a little in the game, and its lettering and crests redrawn as TokenFall's own (`station.js`). The original is `hogwarts_express_-_locomotive.glb`. Its painted lettering on the coaches is taken off and replaced with the train's own name (`carriage.js`, `station.js`).
- The fighter jets over the airport (js/game/airport-jets.js, packed by tools/jets-pack.mjs) are from Sketchfab: ["Sukhoi Su-34 - Fighter Jet - Free"](https://sketchfab.com/3d-models/sukhoi-su-34-figther-jet-free-2e81f16e6769441da3b5bc50237473ce) and ["MiG-35 - Fighter Jet - Free"](https://sketchfab.com/3d-models/mig-35-fighter-jet-free-1dcea306e8a14ed4ab4d11a819cb6676) by [bohmerang](https://sketchfab.com/bohmerang), licensed [CC BY-NC-SA 4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) (non-commercial, share-alike), and ["Concept jet"](https://sketchfab.com/3d-models/concept-jet-69012312f3ab4f13b637b6a188aa3d4c) by [Gabriel](https://sketchfab.com/wokom), licensed [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). The cockpits, instruments and lowered landing gear were removed, the meshes simplified and the textures shrunk.
