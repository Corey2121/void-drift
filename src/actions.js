// Ship abilities: fire, mine, hack, boost, salvo, overcharge.
import './world.js'; // load order: see README, "Code layout"
import {$,V3,G} from './util.js';
import {SYS,HACKREQ,BASECOST,HR,CDMAX} from './data.js';
import {S,ST,used,afford,estPool} from './save.js';
import {sfx} from './audio.js';
import {glow} from './render.js';
import {world,mis,target,dead,P,tv,tv2,select,nearest} from './world.js';
import {startHack} from './hack.js';
import {toast} from './tutorial.js';
import {step} from './story.js';
/* ---------- abilities ---------- */
export function act(a){if(!G.started||dead||G.sheet||G.hacking||G.paused||G.pz||G.story)return;
 if(a==='fire'){G.firing=!G.firing;if(G.firing&&(!target||target.k!=='enemy')){const n=nearest('enemy',700);if(n)select(n);else{G.firing=false;toast('No hostiles on scan')}}}
 else if(a==='mine'){G.mining=!G.mining;if(G.mining){if(!target||target.k!=='rock'){const n=nearest('rock',500);if(n)select(n);else{G.mining=false;toast('No asteroids here. Warp to a belt from the Map.')}}if(G.mining&&used()>=ST.cargo-.01){G.mining=false;toast('Cargo hold full. Dock to unload.')}}}
 else if(a==='hack'){const t=target&&target.k==='can'?target:nearest('can',700);if(!t)toast('No relic cans here. Warp to a derelict relay.');else{select(t);const req=HACKREQ[SYS[S.sys].th];if(S.sk.hacking<req)toast(`Relics here need Hacking ${req}`);else if(P.pos.distanceTo(t.obj.position)>HR)G.auto={e:t,r:HR*.7,then:'hack'};else startHack(t)}}
 else if(a==='boost'){if(S.sk.navigation<1)toast('Train Navigation 1 to unlock Boost');else if(P.cd.boost<=0){P.boost=3;sfx('boost');P.cd.boost=ST.boostCd}}
 else if(a==='salvo'){if(S.sk.gunnery<2)toast('Train Gunnery 2 to unlock Salvo');else if(P.cd.salvo<=0){const t=target&&target.k==='enemy'?target:nearest('enemy',ST.rng*1.4);
  if(!t||P.pos.distanceTo(t.obj.position)>ST.rng*1.4)toast('No hostile in missile range');else{select(t);P.cd.salvo=ST.salvoCd;sfx('missile');for(let i=0;i<3;i++){const o=glow(0xffb347,3);o.position.copy(P.pos).add(tv.set((i-1)*2,1,0));world.add(o);mis.push({o,v:new V3((i-1)*14,10,0).add(tv2.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).multiplyScalar(30)),tg:t,life:5,dmg:ST.dmg*ST.salvoM})}}}}
 else if(a==='over'){if(S.sk.shields<2)toast('Train Shield ops 2 to unlock Overcharge');else if(P.cd.over<=0){P.cd.over=CDMAX.over;sfx('over');S.hp.s=Math.min(ST.sh,S.hp.s+ST.sh*.6);toast('Shields overcharged')}}
 refreshButtons()}
export function refreshButtons(){$('#aFire').classList.toggle('on',G.firing);$('#aMine').classList.toggle('on',G.mining);$('#aBoost').classList.toggle('lk',S.sk.navigation<1);$('#aSalvo').classList.toggle('lk',S.sk.gunnery<2);$('#aOver').classList.toggle('lk',S.sk.shields<2);
 const b=$('#spB');b.textContent=S.sp;b.style.display=S.sp>0?'block':'none';$('#obj').innerHTML=objective()}
export function objective(){if(S.tut>=0)return'';const st=S.stats,mt=Math.max(...S.ships.map(s=>s.t));
 if(st.ore<30&&!S.base)return'<b>Next:</b> open Map, warp to an asteroid belt and tap Mine.';
 if(!S.base)return afford(BASECOST,estPool())?'<b>Next:</b> warp to a planet and establish your base.':'<b>Next:</b> gather 300 Ferrite and 100 Cobaltine in your hold or at Haven station.';
 if(!S.base.m.yard)return'<b>Next:</b> add a Shipyard module from the Base menu.';
 if(st.kills<3)return'<b>Next:</b> build a Lancer and clear a raider den.';
 if(!S.ships.some(x=>x.fit.some(Boolean)))return'<b>Next:</b> build a module in the Shipyard tab and fit it to your ship.';
 if(st.hacks<1)return'<b>Next:</b> hack a relic can at a derelict relay.';
 if(!st.trades)return'<b>Next:</b> sell cargo at a market. Ores pay most where they are scarce.';
 if(!st.missions)return'<b>Next:</b> take a contract from the mission board at Haven or a trade post.';
 const sp=step();if(sp)return`<b>Story:</b> ${sp.t}. Open Missions for the details.`;
 if(mt<3)return'<b>Next:</b> train Engineering and build a tier III hull.';
 if(!S.maw.kills)return'<b>Next:</b> destroy the Maw Sovereign in Ossuary Reach.';
 return'<b>Next:</b> earn Honored standing with every faction, or hunt the Sovereign again for its heart.'}
