# Void Drift

A mobile-first 3D space sandbox game that runs in the browser. Fly in third person, warp between sites and jump between five star systems to mine asteroids, fight raiders, hack relic cans and trade at markets. What you gather builds a planetary base and ships in five tiers, and a skill tree unlocks new abilities.

## Play

Open `index.html` in a browser. It loads Three.js r128 from cdnjs, so it needs an internet connection. Progress saves to the browser's local storage.

New pilots get a seven-step guided first flight (fly, look around, warp, mine, dock, sell, open the shipyard). It can be skipped, and replayed from the start screen.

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
- **Ships:** Burrow (miner), Wisp (scout) and Lancer (warship), each in tiers I–V, built at any tier the shipyard and Engineering skill allow.
- **Fittings:** each hull has 2–4 high and low slots for modules such as rail batteries, strip miners, shield boosters and cargo expanders. Modules are built at a shipyard and fitted while docked.
- **Ship loss:** your active ship and its fittings are destroyed when the hull reaches zero. Insurance bought at a dock pays back 70% of the hull's value, and you always respawn in a free Burrow I.
- **Storage:** Haven station and your base each keep their own storage. Load goods into your hold to move them between docks.
- **Skills:** Mining, Gunnery, Shield ops, Hacking, Navigation and Engineering.
- **Ambushes:** in Ashfall, Morrow Drift and The Hollow, raiders can pull you out of a warp or jump. The chance grows with the value of your cargo, the Map shows the risk, and a disrupted drive spools slower, so escaping takes nerve.
- **Missions:** Haven station and every trade post have a board of three contracts that refreshes every 15 minutes: deliver goods to another system's market (paying more per jump), clear a raider den, or recover a relic. You can hold three at a time, and they complete automatically.
- **Market:** prices differ by system and drift over time. Trade posts buy and sell from your cargo hold, while Haven station and your base trade with their own storage. You hear prices from neighbouring systems for free; market intel shows every system for 30 minutes.
- **Spending credits:** besides trading and insurance, the broker covers missing materials for ship, module and base builds at the local price plus 25%, repair drones fix your hull in the field when no hostiles are on you, and paint jobs change your ship's colours.
- **Effects:** engine trails, hit sparks with a shield bubble or hull flash, mining debris, a dashed amber cursor when your target is out of range, and explosions with flying debris. Settings has a reduced-effects mode for slower phones.
- **Sound and music:** all effects are synthesized with Web Audio. A generated score grows darker in dangerous systems and adds a beat during combat; it has its own volume in Settings and follows the mute button.
- **Performance:** in Automatic graphics mode the game lowers resolution and dust detail when the frame rate stays below 45 fps, and remembers the level for the next launch. Labels update less often, and tracers, explosions and debris reuse pooled objects.

The planned work is tracked in this repository's issues.

## Balance

Every tuning number (stats, enemy scaling, loot, XP, production, market, insurance, credit costs, the breach puzzle, respawn and travel times) lives in the `BAL` table near the top of the script in `index.html`. After changing it, run:

```
node tools/balance-report.mjs
```

It reads the tables straight from `index.html` and prints den and ambush fights for every ship and tier, research lab rates, the best trade route for each good, and hull and insurance values.
