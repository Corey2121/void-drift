// Game data and the BAL balance table: every tuning number in one place.
import './util.js'; // load order: see README, "Code layout"
import {S} from './save.js';
import {BASEP} from './economy.js';
/* ---------- game data ---------- */
export const RES={fer:['Ferrite','#d2ad7f'],cob:['Cobaltine','#5aa9ff'],zyr:['Zyrium','#c172ff'],vst:['Voidstone','#ff4f7b'],sal:['Salvage','#ffb347'],rel:['Relic data','#4fffc4']};
export const SYS=[
 {n:'Halcyon',f:'con',sec:1,star:0xffd890,neb:['#2c4d9a','#6a3a9a'],x:16,y:40,links:[1,2,5],ores:['fer','fer','cob'],th:0,pl:3,belts:2},
 {n:'Tarsis Reach',f:'con',sec:.7,star:0xa8cfff,neb:['#1d6a8a','#2a8a7a'],x:34,y:56,links:[0,3,6],ores:['fer','cob','cob','zyr'],th:1,pl:2,belts:2},
 {n:'Ashfall',f:'com',sec:.5,star:0xff9a66,neb:['#8a3a1a','#9a5a2a'],x:36,y:22,links:[0,3,5,7],ores:['cob','zyr','zyr'],th:2,pl:3,belts:1},
 {n:'Morrow Drift',f:'com',sec:.3,star:0xc9a6ff,neb:['#4a2a8a','#8a3aa0'],x:60,y:38,links:[1,2,4,6,7],ores:['zyr','zyr','vst'],th:3,pl:2,belts:2},
 {n:'The Hollow',f:'cov',sec:0,star:0xff5a72,neb:['#8a1a3a','#3a1a6a'],x:86,y:22,links:[3,7,8],ores:['zyr','vst','vst'],th:4,pl:2,belts:1},
 // stations with character: post.pm multiplies that market's prices for the listed goods
 {n:'Lumen Quay',f:'con',sec:.9,star:0xfff2c0,neb:['#2a6a9a','#4a8aa0'],x:12,y:14,links:[0,2],ores:['fer','fer','fer','cob'],th:0,pl:2,belts:3,post:{n:'Lumen mining hub',d:'cheap Ferrite, Cobaltine and Zyrium',pm:{fer:.85,cob:.85,zyr:.9}}},
 {n:'Pellucid Shoals',f:'com',sec:.4,star:0x8af0ff,neb:['#1a5a6a','#2a3a7a'],x:58,y:60,links:[1,3,8],ores:['cob','zyr','vst'],th:2,pl:1,belts:2,post:{n:'Shoals refinery',d:'pays more for Zyrium and Voidstone',pm:{zyr:1.15,vst:1.25}}},
 {n:'Vesper Rift',f:'cov',sec:.2,star:0xd090ff,neb:['#5a1a7a','#2a1a4a'],x:62,y:10,links:[2,3,4],ores:['zyr','vst'],th:3,pl:2,belts:1,post:{n:'Vesper black market',d:'pays a premium for Relic data and Salvage',pm:{rel:1.4,sal:1.3}}},
 {n:'Ossuary Reach',f:'cov',sec:0,star:0xff7a3a,neb:['#6a2a1a','#3a0a2a'],x:82,y:52,links:[4,6],ores:['vst','vst','zyr'],th:4,pl:1,belts:2}];
// factions: each system's stations belong to one. Standing runs from -100 to 100; each rank starts at its number
export const FAC={con:{n:'Haven Concord',d:'The law in the secure systems. Pays for raider kills and keeps the peace.',col:'#5ef0d2',rival:'cov'},
 com:{n:'Shoals Combine',d:'Miners, haulers and refiners. Rewards deliveries and steady work.',col:'#ffc65a'},
 cov:{n:'Vesper Covenant',d:'Smugglers and relic hunters of the lawless edge. Trades with the raider clans.',col:'#c172ff',rival:'con'}};
export const RANK=[['Hostile',-100],['Wary',-25],['Neutral',0],['Friendly',20],['Trusted',50],['Honored',80]];
export const THREAT=['Secure','Low','Moderate','High','Lawless'],ROM=['I','II','III','IV','V'],HACKREQ=[0,0,1,1,3];
export const secCol=s=>s>=.9?'#5ef0d2':s>=.6?'#9fe870':s>=.4?'#ffc65a':s>=.2?'#ff9a5a':'#ff5a6a';
export const MAWSYS=8; // the end-game site is the last site in Ossuary Reach
export function sites(si){const s=SYS[si],a=[{t:'gate',n:'Jump gate'}];if(si===0)a.push({t:'station',n:'Haven station'});
 for(let i=0;i<s.pl;i++)a.push({t:'planet',n:s.n+' '+ROM[i],pi:i});for(let i=0;i<s.belts;i++)a.push({t:'belt',n:'Asteroid belt '+'AB'[i]});
 a.push({t:'pirate',n:s.th?'Raider den':'Rogue drone nest'});a.push({t:'relic',n:'Derelict relay'});if(si>0)a.push({t:'trade',n:s.post?s.post.n:s.n+' trade post'});if(si===MAWSYS)a.push({t:'maw',n:'The Maw'});return a.map((x,i)=>Object.assign(x,{id:si+':'+i}))}
export const CLS={
 miner:{n:'Burrow',role:'Prospector',hull:110,sh:80,spd:22,dmg:5,rng:50,mine:3,cargo:240,hack:0,col:0xffb347,d:'Wide hold and heavy mining lasers.'},
 scout:{n:'Wisp',role:'Scout',hull:80,sh:90,spd:36,dmg:7,rng:55,mine:1,cargo:80,hack:4,col:0x5ef0d2,d:'Fast, with a codebreaker suite for relics.'},
 war:{n:'Lancer',role:'Warden',hull:170,sh:150,spd:26,dmg:15,rng:70,mine:.6,cargo:60,hack:0,col:0xff6b5a,d:'Heavy guns and thick plating.'},
 // faction hulls: m is the hull they're built on (model and fitting slots); they need Trusted standing with fac
 bulwark:{n:'Bulwark',role:'Concord warden',m:'war',fac:'con',hull:215,sh:185,spd:24,dmg:16,rng:76,mine:.5,cargo:70,hack:0,col:0x5ef0d2,d:'A Concord line ship: the toughest hull in known space.'},
 delver:{n:'Delver',role:'Combine prospector',m:'miner',fac:'com',hull:135,sh:95,spd:21,dmg:5.5,rng:50,mine:4.4,cargo:360,hack:0,col:0xffc65a,d:'A Combine deep miner with a cavernous hold.'},
 shade:{n:'Shade',role:'Covenant runner',m:'scout',fac:'cov',hull:95,sh:110,spd:42,dmg:10,rng:60,mine:1,cargo:100,hack:7,col:0xc172ff,d:'A Covenant smuggler: very fast, with a strong codebreaker.'}};
export const TIERC=[{fer:80},{fer:220,cob:90},{fer:420,cob:220,zyr:90,sal:20},{cob:520,zyr:260,vst:60,sal:60,rel:12},{zyr:720,vst:200,sal:150,rel:35}],CF={miner:1,scout:.8,war:1.25,bulwark:1.45,delver:1.3,shade:1.1};
/* ---------- balance: every tuning number in one place ---------- */
export const BAL={
 tier:{stat:.4,spd:.07,rng:.05},                      // bonus per tier above I
 skill:{mining:.15,gunnery:.12,shields:.12,navigation:.08,hacking:2,engineering:.05},
 defGrid:.06,                                          // hull and shields per defense grid level
 shield:{regen:.05,delay:4},                           // share of max per second; seconds after a hit
 gun:{interval:.5},salvo:{mult:2.6},
 enemy:{hpDrone:40,hp:70,hpTh:60,dmgDrone:2.5,dmg:4,dmgTh:2.6,rng:55,rngTh:5,spd:22,spdTh:2,acc:.75,accBoost:.5,cdMin:1.1,cdVar:.7},
 // enemy roles multiply the base enemy above; mixes list who shows up at each threat level (0-4)
 roles:{raider:{n:'',hp:1,dmg:1,rng:1,spd:1,cd:1},
  interceptor:{n:'interceptor',hp:.6,dmg:.6,rng:.75,spd:1.6,cd:.7,hunt:420},   // hunts miners from 420 m
  heavy:{n:'heavy',hp:1.7,dmg:1.4,rng:1.55,spd:.6,cd:1.5},
  disruptor:{n:'disruptor',hp:.9,dmg:.4,rng:1.1,spd:1,cd:1,slow:.6},          // slows you and scrambles your warp drive in range
  boss:{n:'warlord',hp:3,dmg:1.4,rng:1.3,spd:.8,cd:1.1,loot:4},
  sovereign:{n:'Maw Sovereign',hp:16,dmg:2.6,rng:1.7,spd:.45,cd:1,loot:0},  // the end-game boss: see BAL.maw
  hauler:{n:'convoy hauler',hp:3,dmg:0,rng:0,spd:.45,cd:1,loot:3}},           // unarmed; flees and jumps out
 denMix:[['raider','raider','raider'],['interceptor','raider','raider'],['interceptor','heavy','raider','boss'],['interceptor','heavy','disruptor','raider','boss'],['interceptor','heavy','disruptor','raider','boss']],
 ambMix:[[],[],['interceptor','raider'],['interceptor','disruptor','raider'],['interceptor','heavy','disruptor']],
 loot:{sal:3,salTh:4,bounty:10,bountyTh:15,denOre:20,denOreTh:15},
 xp:{perSP:100,ore:.5,kill:15,killTh:12,den:20,hack:50,hackTh:25,hackSPChance:.15},
 base:{refinery:{fer:4,cob:2,zyr:1,vst:.4},lab:.015,offlineCap:14400}, // per module level per minute; lab in SP; cap in seconds
 market:{scarcity:[1.25,1,.88,.8],salSafe:1.3,salTh:.1,relSafe:1.45,relTh:.12,spread:.15,drift:.16,period:600000},
 insurance:{cost:.3,pay:.7},
 credits:{broker:.25,repair:1.5,intel:{cost:120,mins:30}},  // broker markup on missing materials; cr per hull point; market intel
 respawn:{den:180000,belt:600000,relic:300000},       // milliseconds
 travel:{warp:2.4,jump:4,nav:.08,disrupted:1.5},
 // rare events on arrival at a belt, planet or gate: meteor showers, wandering derelicts, raider convoys
 events:{chance:.12,meteorTime:60,meteorEvery:2.2,meteorDmg:6,meteorDmgTh:3,meteorRocks:5,convoyTime:90,haulOre:30,haulOreTh:15},
 ambush:{chance:[0,0,.06,.1,.15],perCr:.000012,max:.5},
 // relic breach, by threat 0-4: share of scrambled readings, decoy cores, probes between firewall spreads, trace timer (s); extra integrity per threat level
 hack:{noise:[0,.15,.2,.25,.3],decoy:[0,0,1,1,2],decoyCost:1,spread:[0,0,8,7,6],timer:[0,0,0,50,40],integTh:3,filter:.5,ghostTime:15,ghostSpread:2},
 // standing changes; rankPay is the mission pay bonus per rank above Neutral; the ranks that unlock faction modules, hulls and paint
 rep:{mission:4,missionTh:2,rival:.4,kill:.4,killRival:.25,warlord:2,hauler:1,hack:1,rankPay:.1,fitRank:20,hullRank:50,paintRank:80},
 // the Maw: boss lance (telegraphed; dodge by boosting or leaving range), escort waves at these hull shares, rewards
 maw:{respawn:1800000,lance:180,lanceEvery:9,lanceCharge:2.6,lanceRange:1.5,waves:[.66,.33],cr:6000,xp:400,vst:40,rel:15,heart:.35},
 missions:{offers:3,active:3,refresh:900000,reach:2,                  // offers per board, max held, board refresh (ms), max jumps away
  amount:{fer:[60,120],cob:[40,80],zyr:[20,40],vst:[8,16],sal:[15,30]},
  deliver:{margin:.35,perHop:.2,flat:80},clear:{base:150,th:350},relic:{base:200,th:300},xp:{base:30,th:30}}};
export const pct=x=>Math.round(x*100)+'%';
export const SK={
 mining:['Mining',`+${pct(BAL.skill.mining)} ore yield per level.`,{3:'Deep core laser: mine Voidstone'}],
 gunnery:['Gunnery',`+${pct(BAL.skill.gunnery)} weapon damage per level.`,{2:'Salvo: fire a homing missile volley'}],
 shields:['Shield ops',`+${pct(BAL.skill.shields)} shield capacity per level.`,{2:'Overcharge: restore 60% shields at once'}],
 hacking:['Hacking',`+${BAL.skill.hacking} breach integrity per level.`,{1:'Breach relics in Ashfall and Morrow Drift',2:'Trace: reveal one firewall as a breach starts',3:'Breach relics in The Hollow',4:'Filter: half as many scrambled readings',5:'Ghost: firewalls spread slower and traces run 15 s longer'}],
 navigation:['Navigation',`+${pct(BAL.skill.navigation)} speed and faster warp and jump spool per level.`,{1:'Boost: afterburner burst'}],
 engineering:['Engineering',`Each level allows one higher ship tier and cuts ship and module costs ${pct(BAL.skill.engineering)}.`,{1:'Tier II hulls',2:'Tier III hulls',3:'Tier IV hulls',4:'Tier V hulls'}]};
export const MODS={hub:['Command hub','Sets the level cap for every other module.',200],ref:['Refinery','Extracts ore from the planet while you fly, even offline.',150],yard:['Shipyard','Builds ships up to its level in tier.',180],lab:['Research lab','Generates skill points over time.',160],def:['Defense grid',`+${pct(BAL.defGrid)} hull and shields on every ship per level.`,140]};
export const BASECOST={fer:300,cob:100},MR=42,HR=26,CDMAX={boost:12,salvo:14,over:25};
// fittings: H = high slot (weapons, mining), L = low slot (defence, utility)
export const SLOTS={miner:['H','L','H','L'],scout:['H','L','L','L'],war:['H','L','H','H']},NSLOT=[2,2,3,3,4];
export const hullOf=c=>CLS[c].m||c;
export const slotsOf=sh=>{const b=hullOf(sh.c);return SLOTS[b].concat(b==='war'?'L':'H').slice(0,NSLOT[sh.t-1])};
export const FIT={
 rail:{n:'Rail battery',s:'H',d:'+25% gun damage',c:{fer:120,cob:60},y:1,f:x=>{x.dmg*=1.25}},
 lance:{n:'Long lance',s:'H',d:'+35% weapon range',c:{fer:100,cob:80},y:1,f:x=>{x.rng*=1.35}},
 strip:{n:'Strip miner',s:'H',d:'+40% mining yield, +15% mining range',c:{fer:140,cob:40},y:1,f:x=>{x.mine*=1.4;x.mrng*=1.15}},
 rack:{n:'Missile rack',s:'H',d:'Salvo hits 50% harder and recharges 30% faster',c:{cob:120,zyr:40},y:2,f:x=>{x.salvoM*=1.5;x.salvoCd*=.7}},
 booster:{n:'Shield booster',s:'L',d:'+25% shield, +50% shield recharge',c:{cob:100,zyr:20},y:1,f:x=>{x.sh*=1.25;x.regen*=1.5}},
 plates:{n:'Armor plates',s:'L',d:'+30% hull, −5% speed',c:{fer:200},y:1,f:x=>{x.hull*=1.3;x.spd*=.95}},
 expander:{n:'Cargo expander',s:'L',d:'+35% cargo hold, −5% speed',c:{fer:150,cob:30},y:1,f:x=>{x.cargo=Math.round(x.cargo*1.35);x.spd*=.95}},
 coils:{n:'Afterburner coils',s:'L',d:'+12% speed, Boost recharges 30% faster',c:{cob:80,zyr:30},y:2,f:x=>{x.spd*=1.12;x.boostCd*=.7}},
 codebreaker:{n:'Codebreaker',s:'L',d:'+4 breach integrity',c:{cob:60,rel:6},y:1,f:x=>{x.hack+=4}},
 // faction modules (need Friendly standing) and the Maw's rare drop (never built)
 aegis:{n:'Aegis projector',s:'L',d:'+20% hull and shield',c:{cob:160,zyr:60},y:2,fac:'con',f:x=>{x.hull*=1.2;x.sh*=1.2}},
 drill:{n:'Deep core drill',s:'H',d:'+60% mining yield, and mines Voidstone without Mining 3',c:{fer:220,zyr:60},y:2,fac:'com',f:x=>{x.mine*=1.6;x.deep=1}},
 ghost:{n:'Ghost codebreaker',s:'L',d:'+6 breach integrity, +10% speed',c:{zyr:60,rel:10},y:2,fac:'cov',f:x=>{x.hack+=6;x.spd*=1.1}},
 heart:{n:'Sovereign heart',s:'L',d:'+15% gun damage, shield and speed. Only the Maw Sovereign carries one.',drop:1,f:x=>{x.dmg*=1.15;x.sh*=1.15;x.spd*=1.15}}};
export const SLOTN={H:'High slot',L:'Low slot'};
// paint jobs: a = accent colour, h = hull colour; bought once with credits, then usable on any ship
export const PAINT=[{n:'Factory',cr:0},{n:'Ember',a:0xff7a2e,cr:250},{n:'Glacier',a:0x9fdcff,cr:250},{n:'Viridian',a:0x6cf07a,cr:400},{n:'Royal',a:0xa47bff,cr:600},{n:'Gilded',a:0xffd25a,h:0xd9c48a,cr:1500},{n:'Shadow',a:0xff3b6a,h:0x3a4049,cr:2000},
 // earned, not bought: Honored standing with a faction, or the first Maw Sovereign kill
 {n:'Concord',a:0x5ef0d2,h:0xe8eef2,fac:'con'},{n:'Combine',a:0xffc65a,h:0x6a5a3a,fac:'com'},{n:'Covenant',a:0xc172ff,h:0x24202e,fac:'cov'},{n:'Abyssal',a:0xff2a5a,h:0x14161c,maw:1}];
// the story, one step at a time: relic and clear happen at that system's relay or den, dock and deliver at its market, boss at the Maw
export const STORY=[
 {si:0,type:'relic',t:'Ghost in the relay',rew:300,xp:60,rep:{con:5},
  d:"Haven Concord has picked up a faint signal repeating from the derelict relay in Halcyon, and nobody can read it. Breach one of the relay's relic cans and pull its source data.",
  done:"The data is a fragment of a star chart pointing past The Hollow, signed with a sigil nobody at Haven recognises. The archivists at Lumen Quay collect old sigils."},
 {si:5,type:'dock',t:'The archivists',rew:200,xp:40,rep:{con:3},
  d:"Take the sigil to the Lumen mining hub in Lumen Quay, where the archivists keep their records. Dock there.",
  done:"The archivist goes pale. The sigil belongs to the Ossuary, a vault ship that vanished with its crew a century ago. A decoder for its codes was sold to a raider crew in Tarsis Reach last month."},
 {si:1,type:'clear',t:'Take back the decoder',rew:600,xp:90,rep:{con:6,cov:-3},
  d:"The raiders holding the decoder are holed up in the Tarsis Reach raider den. Clear the den and take it back.",
  done:"The decoder was in the raiders' stash, but its cells are drained. Only Zyrium will recharge them, and the foundry at the Ashfall trade post can do the work."},
 {si:2,type:'deliver',k:'zyr',n:40,t:'Recharge the decoder',rew:1200,xp:110,rep:{com:6},
  d:"Bring 40 Zyrium to the Ashfall trade post so the foundry can recharge the decoder. Dock there with the Zyrium in your hold.",
  done:"The decoder hums back to life. The chart fragment resolves, and points to a second beacon buried in the Morrow Drift relay."},
 {si:3,type:'relic',t:'The second beacon',rew:900,xp:130,rep:{com:3,cov:3},
  d:"Breach a relic can at the derelict relay in Morrow Drift to recover the second beacon. You need Hacking 1.",
  done:"The beacon is a warning, repeated in an old Concord cipher: do not open the Maw. Combine records list the Shoals refinery as the last port the vault ship called at."},
 {si:6,type:'dock',t:'Last port of call',rew:500,xp:80,rep:{com:5},
  d:"Dock at the Shoals refinery in Pellucid Shoals and ask to see the Combine's old ledgers.",
  done:"The ledgers show the vault ship took on cargo it never declared, and paid in Covenant scrip. The Covenant control the way on, and their broker in Vesper Rift will want a toll."},
 {si:7,type:'deliver',k:'sal',n:30,t:'The Covenant toll',rew:1400,xp:150,rep:{cov:8},
  d:"Bring 30 Salvage to the Vesper black market in Vesper Rift as the Covenant's toll. Dock there with the Salvage in your hold.",
  done:"The broker takes the toll and talks. The vault ship's key was broken into fragments and hidden in the derelict relay of The Hollow."},
 {si:4,type:'relic',t:'The key fragments',rew:1800,xp:200,rep:{cov:5},
  d:"Breach a relic can at the derelict relay in The Hollow to recover the key. You need Hacking 3.",
  done:"The fragments lock together. In Ossuary Reach the Maw opens: a tear in space around the wreck of the vault ship. Something there is still guarding it."},
 {si:8,type:'boss',t:'Into the Maw',rew:5000,xp:300,rep:{con:10,com:10,cov:10},
  d:"Warp to the Maw in Ossuary Reach and destroy the Maw Sovereign. Bring your best ship: it calls escorts as it weakens, and when it charges its lance, boost or get out of range.",
  done:"The Sovereign breaks apart and the Maw falls silent. The signal stops for good. All three factions owe you, and the Sovereign returns every half hour for anyone who wants another fight."}];
export const HULLC=[0x8d98a5,0x9fa9b4,0xb3b9c2,0xc9c2ae,0xe2d7b5];
export function fitCost(k){const o={};if(!FIT[k].c)return o;for(const[r,v]of Object.entries(FIT[k].c))o[r]=Math.round(v*(1-BAL.skill.engineering*S.sk.engineering));return o}
export function fitArr(sh){const n=slotsOf(sh).length;sh.fit=(sh.fit||[]).slice(0,n);while(sh.fit.length<n)sh.fit.push(null);return sh.fit}
export function modCost(k,l){const f=[1,2.2,4.5,8,14][l-1],b=MODS[k][2],c={fer:Math.round(b*f)};if(l>=2)c.cob=Math.round(b*.5*f);if(l>=3)c.zyr=Math.round(b*.25*f);if(l>=4){c.vst=Math.round(b*.1*f);c.rel=l*5}return c}
export const hullValue=(c,t)=>Object.entries(shipCost(c,t)).reduce((a,[k,v])=>a+v*BASEP[k],0);
export const insCost=s=>Math.round(hullValue(s.c,s.t)*BAL.insurance.cost),insPay=s=>Math.round(hullValue(s.c,s.t)*BAL.insurance.pay);
export function shipCost(c,t){const o={};for(const[k,v]of Object.entries(TIERC[t-1]))o[k]=Math.round(v*CF[c]*(1-BAL.skill.engineering*S.sk.engineering));return o}
