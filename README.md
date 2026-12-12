# Void Drift

A mobile-first 3D space sandbox game that runs in the browser. Fly in third person, warp between sites and jump between nine star systems to mine asteroids, fight raiders, hack relic cans and trade at markets. What you gather builds a planetary base and ships in five tiers, and a skill tree unlocks new abilities.

## Play

The game is built with [Vite](https://vite.dev). With Node.js installed:

```
npm install
npm run dev      # local server with live reload at http://localhost:5173
npm run build    # one self-contained page at dist/index.html
```

`dist/index.html` has every script and style inlined, so it can be opened straight from disk or published as a single page. Three.js and the fonts are bundled into it, so it plays offline. Progress saves to the browser's local storage.

New pilots get a seven-step guided first flight (fly, look around, warp, mine, dock, sell, open the shipyard). It can be skipped, and replayed from the start screen.

## Phone apps

The same page is wrapped as an iOS and Android app with [Capacitor](https://capacitorjs.com). The `android/` and `ios/` folders are the native projects; `capacitor.config.json` sets the app id (`io.github.corey2121.voiddrift`, change it before publishing under your own name), the app name and the splash screen.

To build without installing anything, see [Automatic builds](#automatic-builds). Building them yourself needs Node.js 24 or later, [Android Studio](https://developer.android.com/studio) with the Android SDK for Android, and a Mac with Xcode for iOS. Then:

```
npm run android  # builds the page, copies it into both projects, opens Android Studio
npm run ios      # the same, then opens Xcode
npm run cap:sync # build and copy only
```

Run or archive the app from Android Studio or Xcode. After changing the game, run `npm run cap:sync` (or either command above) so the apps get the new page.

The app icon and splash screen are made from `resources/icon.png`, `icon-foreground.png`, `icon-background.png` (1024×1024) and `splash.png` (2732×2732). After editing them, run `npm run assets` to regenerate every size.

In the app, the game:

- pauses and saves when you switch away, and quiets the audio until you return;
- vibrates on hits and explosions (Settings, Sound; the phone's browser does this too where it supports vibration);
- uses Android's back button to close the open sheet or puzzle, then pause, then leave the app.

Cloud saves need the Claude sign-in that the published page has, so in the app progress stays on the device; use a save code from Settings to move a pilot between the app and the page.

## Tests

```
npm test         # builds the page, then runs the browser tests in tests/
```

The tests use [Playwright](https://playwright.dev) to play the built page in Chromium: the first-flight tutorial, mining, combat, hacking, the shipyard, missions, warp scrambling, save codes and files, cloud saves across three devices, pausing and vibration. Run `npx playwright install chromium` once first.

## Automatic builds

GitHub Actions (`.github/workflows/build.yml`) does three things:

- **Every push and pull request:** runs the tests.
- **Every push to main, or a manual run:** builds the Android app. Open the run under the repository's Actions tab and download **void-drift-android** at the bottom; it holds `app-debug.apk`, which installs on an Android phone once you allow installs from unknown sources.
- **A manual run with "Build the iOS app" ticked:** builds the iOS app on a GitHub Mac and uploads it to TestFlight, so you can install it on an iPhone with Apple's TestFlight app. No Mac of your own is needed.

To start a manual run: Actions tab, **Test and build**, **Run workflow**.

### Setting up the iOS build (once)

1. Join the [Apple Developer Program](https://developer.apple.com/programs/) ($99 a year).
2. In [App Store Connect](https://appstoreconnect.apple.com), under Apps, add a new iOS app with the bundle ID `io.github.corey2121.voiddrift` (register it under Certificates, Identifiers & Profiles first if it isn't listed).
3. In App Store Connect, Users and Access, Integrations, App Store Connect API, create a **Team Key** with **Admin** access (needed so the build can create its own signing certificate). Download the `.p8` file; it can only be downloaded once.
4. In this repository on GitHub: Settings, Secrets and variables, Actions, add four repository secrets:

| Secret | Value |
| --- | --- |
| `APPLE_TEAM_ID` | Your Team ID (Apple Developer account, Membership details) |
| `APP_STORE_CONNECT_KEY_ID` | The key's Key ID |
| `APP_STORE_CONNECT_ISSUER_ID` | The Issuer ID shown above the keys list |
| `APP_STORE_CONNECT_KEY` | The whole text of the `.p8` file, including the BEGIN and END lines |

5. Run the workflow with the iOS box ticked. The build appears in App Store Connect under TestFlight after Apple finishes processing it (usually 10 to 30 minutes). Add yourself as an internal tester there, then install it with the TestFlight app.

Each build is numbered with the workflow's run number, and the version comes from `version` in `package.json`. Builds on GitHub's Macs use up the free monthly Actions allowance about ten times faster than the Linux jobs, so the iOS build only runs when you ask for it.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Fly | Left joystick | WASD / arrow keys |
| Look around / zoom | Drag the sky / pinch | Mouse drag / wheel |
| Fire, Mine, Hack | Action buttons | Space, F, H |
| Boost, Salvo, Shield | Action buttons | Shift, Q, E |
| Star map | Map button | M |
| Settings (camera, music volume, sound, graphics, effects, tutorial) | Gear button | |

## Systems

- **Travel:** warp between sites in a system, and jump to connected systems across a nine-system web on the star map.
- **Stations with character:** the Lumen mining hub sells ore cheaply, the Shoals refinery pays more for Zyrium and Voidstone, and the Vesper black market pays a premium for Relic data and Salvage.
- **Events:** arriving at a belt, planet or gate sometimes starts a meteor shower (rich rocks, falling debris), a wandering derelict with relic cans, or a raider convoy whose unarmed hauler carries rich cargo and jumps out after 90 seconds.
- **Mining:** four ores, with rarer ones in more dangerous systems. Voidstone needs Mining 3.
- **Combat:** raiders grow stronger with each system's threat level, and come in roles: fast interceptors that hunt miners, slow heavies that hit hard from long range, disruptors that slow you and scramble your warp drive, and warlord bosses guarding dens from Ashfall on. Kills pay salvage and a bounty.
- **Hacking:** a 5×5 breach puzzle in which each open cell shows its distance to the core. Riskier systems scramble some readings, hide decoy cores that fake a second signal, grow firewalls as you probe, and in Morrow Drift and The Hollow run a trace timer. Hacking 4 and 5 filter the noise and slow the trace.
- **Base:** command hub, refinery, shipyard, research lab and defense grid. The refinery and lab keep working while you're offline.
- **Ships:** Burrow (miner), Wisp (scout) and Lancer (warship), each in tiers I–V, built at any tier the shipyard and Engineering skill allow. Three faction hulls join them once your standing is high enough.
- **Fittings:** each hull has 2–4 high and low slots for modules such as rail batteries, strip miners, shield boosters and cargo expanders. Modules are built at a shipyard and fitted while docked.
- **Ship loss:** your active ship and its fittings are destroyed when the hull reaches zero. Insurance bought at a dock pays back 70% of the hull's value, and you always respawn in a free Burrow I.
- **Storage:** Haven station and your base each keep their own storage. Load goods into your hold to move them between docks.
- **Skills:** Mining, Gunnery, Shield ops, Hacking, Navigation and Engineering.
- **Ambushes:** in Ashfall, Morrow Drift and The Hollow, raiders can pull you out of a warp or jump. The chance grows with the value of your cargo, the Map shows the risk, and a disrupted drive spools slower, so escaping takes nerve.
- **Missions:** Haven station and every trade post have a board of three contracts that refreshes every 15 minutes: deliver goods to another system's market (paying more per jump), clear a raider den, or recover a relic. You can hold three at a time, and they complete automatically.
- **Factions:** the Haven Concord, Shoals Combine and Vesper Covenant each run the stations in three systems. Missions raise your standing with the faction whose board you took them from (and lower it a little with its rival: the Concord and Covenant don't get along); killing raiders pleases the Concord and angers the Covenant; hacking relics pleases the Covenant. Better standing makes their missions pay more and unlocks a faction module at Friendly, a faction hull at Trusted (the Bulwark warship, Delver miner and Shade runner) and a faction paint at Honored. At Hostile, their mission boards close to you.
- **Story:** after the first flight, a nine-chapter story, The Silent Signal, leads through all nine systems: hacking relays, clearing dens, running deliveries and visiting stations, with a dialog at the end of each chapter. The current chapter is at the top of the Missions sheet and in the Next line.
- **The Maw:** the story's last chapter opens the Maw in Ossuary Reach, guarded by the Maw Sovereign. It calls in escorts at two-thirds and one-third hull, and charges a lance you can dodge by boosting or getting out of range. It pays credits, Voidstone and Relic data, always drops a Sovereign heart module the first time (and sometimes after), unlocks the Abyssal paint, and returns every 30 minutes. `npm run balance` estimates how each tier V hull fares against it.
- **Market:** prices differ by system and drift over time. Trade posts buy and sell from your cargo hold, while Haven station and your base trade with their own storage. You hear prices from neighbouring systems for free; market intel shows every system for 30 minutes.
- **Spending credits:** besides trading and insurance, the broker covers missing materials for ship, module and base builds at the local price plus 25%, repair drones fix your hull in the field when no hostiles are on you, and paint jobs change your ship's colours.
- **Effects:** engine trails, hit sparks with a shield bubble or hull flash, mining debris, a dashed amber cursor when your target is out of range, and explosions with flying debris. Settings has a reduced-effects mode for slower phones.
- **Saves:** progress saves to the browser automatically. Played at the game's claude.ai link, it also keeps a cloud save tied to your claude.ai sign-in, in storage private to you, and uploads every minute while you play. A new device loads the cloud save; if two devices have different progress, the game asks which to keep rather than overwriting either. Starting a new pilot never replaces the cloud save without asking. Settings can also show a save code or download a save file, and import either, so progress can move between browsers anywhere. Imported saves are checked and rebuilt from known fields before they load.
- **Sound and music:** all effects are synthesized with Web Audio. A generated score grows darker in dangerous systems and adds a beat during combat; it has its own volume in Settings and follows the mute button.
- **Performance:** in Automatic graphics mode the game lowers resolution and dust detail when the frame rate stays below 45 fps, and remembers the level for the next launch. Labels update less often, and tracers, explosions and debris reuse pooled objects.

The planned work is tracked in this repository's issues.

## Balance

Every tuning number (stats, enemy scaling, loot, XP, production, market, insurance, credit costs, the breach puzzle, respawn and travel times) lives in the `BAL` table in `src/data.js`. After changing it, run:

```
npm run balance
```

It reads the tables straight from `src/data.js` and `src/economy.js` and prints den and ambush fights for every ship and tier, research lab rates, the best trade route for each good, and hull and insurance values.

## Code layout

`index.html` holds the page markup, `src/style.css` the styles, and `src/` the game as ES modules:

| Module | What it does |
| --- | --- |
| `util.js` | Small helpers, and `G`, the runtime state several modules change |
| `data.js` | Systems, ships, skills, fittings, paints and the `BAL` balance table |
| `save.js` | Device preferences and the save game |
| `economy.js` | Market prices, the broker, repairs and market intel |
| `audio.js` | Synthesized sound effects and the generative music |
| `render.js` | Three.js renderer, graphics detail, sky, particles and models |
| `world.js` | Sites, events, entities, markers, effects, hits, death and warping |
| `actions.js` | Ship abilities |
| `hack.js` | The relic breach puzzle |
| `ui.js` | Docking and every bottom sheet |
| `missions.js` | Mission boards and contracts |
| `story.js` | Faction standing, the story and the Maw Sovereign fight |
| `tutorial.js` | The guided first flight and toasts |
| `input.js` | Touch, mouse and keyboard |
| `sim.js` | The per-frame simulation, HUD, camera and render loop |
| `cloud.js` | Cloud saves, save codes and save files |
| `native.js` | Vibration, pausing when the game is hidden, and the phone app's back button and splash screen |
| `main.js` | Boot, timers and the launch screen |

Two conventions keep this working:

- **Shared state lives on `G`.** An imported binding can't be reassigned by the importing module, so the handful of variables that several modules change (flight state such as `G.firing`, `G.docked` and `G.warp`, and camera state such as `G.camYaw`) are properties of one object. Everything else is a plain import.
- **Modules load in a fixed order.** Each module's first import is the module before it in the table, and `index.html` loads `main.js`. That chain makes their top-level code run in table order, so a module can use another's constants at load time as long as that module comes earlier in the table. Calls into later modules belong inside functions.
