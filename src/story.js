// Faction standing, the story and its dialog, and the Maw boss fight.
import './missions.js'; // load order: see README, "Code layout"
import {$,V3,fmt,rnd,G} from './util.js';
import {RES,SYS,sites,FAC,RANK,STORY,BAL,MAWSYS,CLS,FIT,PAINT} from './data.js';
import {S,save,gainXP} from './save.js';
import {sfx} from './audio.js';
import {P,addEnemy,tracer,boom,hurt,hitFxP} from './world.js';
import {refreshButtons} from './actions.js';
import {toast} from './tutorial.js';

/* ---------- faction standing ---------- */
const NEUTRAL=2;
export const rankOf=v=>RANK.reduce((a,r,i)=>v>=r[1]?i:a,0);
export const rankN=f=>RANK[rankOf(S.rep[f])][0];
export const hostile=f=>rankOf(S.rep[f])===0;
export const facOf=si=>SYS[si].f;
// missions pay more the better your standing with the board's faction
export const repPay=f=>1+BAL.rep.rankPay*Math.max(0,rankOf(S.rep[f])-NEUTRAL);
// what each faction unlocks, and at what standing
export function perks(f){const R=BAL.rep,fit=Object.keys(FIT).find(k=>FIT[k].fac===f),hull=Object.keys(CLS).find(k=>CLS[k].fac===f),paint=PAINT.find(p=>p.fac===f);
 return[[R.fitRank,`${FIT[fit].n} module`],[R.hullRank,`${CLS[hull].n} hull`],[R.paintRank,`${paint.n} paint`]]}
export function repAdd(f,n){if(!n||!FAC[f])return;const a=rankOf(S.rep[f]);S.rep[f]=Math.max(-100,Math.min(100,Math.round((S.rep[f]+n)*100)/100));const b=rankOf(S.rep[f]);
 if(a===b)return;const up=b>a,un=up?perks(f).filter(([v])=>v>=RANK[b][1]&&v<(RANK[b+1]?RANK[b+1][1]:999)).map(p=>p[1]):[];
 toast(`${FAC[f].n} standing: ${RANK[b][0]}`+(un.length?` · ${un.join(', ')} unlocked`:'')+(b===0?'. Their boards close to you.':''));if(up)sfx('skill')}
// a gain with one faction costs a little with its rival
export function repWork(f,n){repAdd(f,n);const r=FAC[f].rival;if(r&&n>0)repAdd(r,-n*BAL.rep.rival)}
// standing from a kill: the Concord pays for raiders, the Covenant trades with them
export function repKill(e){if(e.drone||e.role==='sovereign')return;const R=BAL.rep,n=e.role==='hauler'?R.hauler:e.role==='boss'?R.warlord:R.kill;repAdd('con',n);repAdd('cov',-(e.role==='boss'||e.role==='hauler'?n/2:R.killRival))}

/* ---------- story ---------- */
export const step=()=>STORY[S.story]||null;
export const mawSite=()=>sites(MAWSYS).find(x=>x.t==='maw').id;
export const mawOpen=()=>S.story>=STORY.length-1;
export function storySite(st){if(st.type==='boss')return mawSite();const t={relic:'relic',clear:'pirate',dock:'trade',deliver:'trade'}[st.type];return sites(st.si).find(x=>x.t===t).id}
// called when something happens where a story step might be waiting: returns true if the step completed
export function storyEvent(type){const st=step();if(!st||S.tut>=0||st.type!==type||S.site!==storySite(st))return false;
 if(type==='deliver'){const have=Math.floor(S.cargo[st.k]||0);if(have<st.n){toast(`Story: bring ${st.n} ${RES[st.k][0]} in your hold. You have ${have}.`);return false}S.cargo[st.k]-=st.n;if(S.cargo[st.k]<1e-6)delete S.cargo[st.k]}
 const n=S.story;S.story++;S.cr+=st.rew;gainXP(st.xp);for(const[f,v]of Object.entries(st.rep))repAdd(f,v);sfx('win');save();refreshButtons();showStory(n);return true}
const sEl=$('#story');
export function showStory(n){const st=STORY[n],nx=STORY[n+1];G.story=true;
 $('#stS').textContent=`Story · chapter ${n+1} of ${STORY.length} complete`;$('#stH').textContent=st.t;$('#stD').textContent=st.done;
 $('#stR').textContent=`+${fmt(st.rew)} cr · +${st.xp} XP · `+Object.entries(st.rep).map(([f,v])=>`${v>0?'+':''}${v} ${FAC[f].n}`).join(', ');
 $('#stN').innerHTML=nx?`<b>Next: ${nx.t}.</b> ${nx.d}`:'<b>Story complete.</b> The Maw stays open in Ossuary Reach.';sEl.classList.add('open');$('#stGo').focus()}
$('#stGo').addEventListener('click',()=>{sEl.classList.remove('open');G.story=false});

/* ---------- the Maw Sovereign ---------- */
export function spawnMaw(r){const Q=BAL.maw;if(S.maw.cl&&Date.now()-S.maw.cl<Q.respawn){toast(`The Maw is quiet. The Sovereign returns in ${Math.ceil((Q.respawn-(Date.now()-S.maw.cl))/60000)} min`);return}
 const b=addEnemy(new V3(0,0,340),4,false,'sovereign');b.lt=Q.lanceEvery*.6;b.chg=0;b.wave=0;
 for(const role of['heavy','interceptor'])addEnemy(new V3((r()-.5)*170,(r()-.5)*20,250+r()*60),4,false,role);
 toast('The Maw Sovereign guards the wreck. Watch for its lance.')}
// escort waves as it weakens, and a charged lance you can dodge by boosting or getting out of range
export function sovTick(e,d,dt){const Q=BAL.maw;
 while(e.wave<Q.waves.length&&e.hp/e.max<Q.waves[e.wave]){e.wave++;const o=e.obj.position;
  for(const role of['heavy','interceptor','disruptor'].slice(0,1+e.wave))addEnemy(new V3(o.x+(rnd()-.5)*90,o.y+(rnd()-.5)*20,o.z-40+(rnd()-.5)*60),4,false,role).agg=true;sfx('alarm');toast('The Sovereign calls in escorts')}
 if(e.chg>0){e.chg-=dt;e.cg.visible=true;e.cg.scale.setScalar(2+(1-e.chg/Q.lanceCharge)*9);
  if(e.chg<=0){e.cg.visible=false;e.lt=Q.lanceEvery;const o=e.obj.position;for(let i=0;i<3;i++)tracer(o,P.pos,0xff2a5a);
   if(d<e.rng*Q.lanceRange&&P.boost<=0){hurt(Q.lance,o);boom(P.pos,1.1);toast('The lance hit you')}else{hitFxP(o,true);toast('You slipped the lance')}}}
 else{e.lt-=dt;if(e.lt<=0){e.chg=Q.lanceCharge;sfx('alarm');toast('The Sovereign is charging its lance! Boost or get out of range.')}}}
export function mawWin(){const Q=BAL.maw,first=!S.maw.kills,heart=first||rnd()<Q.heart;S.maw.kills++;S.maw.cl=Date.now();S.cr+=Q.cr;gainXP(Q.xp);
 for(const[k,v]of[['vst',Q.vst],['rel',Q.rel]])S.stores.haven[k]=(S.stores.haven[k]||0)+v;if(heart)S.mods.heart=(S.mods.heart||0)+1;sfx('win');
 toast(`Maw Sovereign destroyed · +${fmt(Q.cr)} cr. ${Q.vst} Voidstone and ${Q.rel} Relic data shipped to Haven storage`);
 if(heart)toast('You pulled a Sovereign heart from the wreck. Fit it at any dock.');if(first)toast('Abyssal paint unlocked');
 storyEvent('boss');save()}
