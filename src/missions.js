// Mission boards and contract tracking.
import './ui.js'; // load order: see README, "Code layout"
import {fmt,mul,hash,G} from './util.js';
import {RES,SYS,sites,BAL} from './data.js';
import {S,save,gainXP} from './save.js';
import {BASEP} from './economy.js';
import {sfx} from './audio.js';
import {curSite} from './world.js';
import {refreshButtons} from './actions.js';
import {toast} from './tutorial.js';
import {facOf,repPay,repWork,repAdd,storyEvent} from './story.js';
/* ---------- missions ---------- */
export const marketDock=si=>si===0?'0:1':sites(si).find(x=>x.t==='trade').id;
export function hopsFrom(a){const d=SYS.map(()=>1e9),q=[a];d[a]=0;while(q.length){const x=q.shift();for(const y of SYS[x].links)if(d[y]>d[x]+1){d[y]=d[x]+1;q.push(y)}}return d}
export function nextHop(a,b){if(a===b)return a;const d=hopsFrom(b);return SYS[a].links.reduce((m,y)=>d[y]<d[m]?y:m,SYS[a].links[0])}
export const siteName=id=>{const[a,b]=id.split(':').map(Number);return sites(a)[b].n};
export function mTitle(m){return m.type==='deliver'?`Deliver ${m.n} ${RES[m.k][0]} to ${siteName(m.site)}`:m.type==='clear'?`Clear the ${siteName(m.site).toLowerCase()} in ${SYS[m.si].n}`:`Recover a relic from the derelict relay in ${SYS[m.si].n}`}
export function boardOffers(dock){const Q=BAL.missions,slot=Math.floor(Date.now()/Q.refresh),r=mul(hash(dock+'@'+slot)),si=+dock.split(':')[0],h=hopsFrom(si),near=SYS.map((_,i)=>i).filter(i=>h[i]<=Q.reach),out=[];
 for(let i=0;i<Q.offers;i++){const type=['deliver','clear','relic'][Math.floor(r()*3)],m={id:dock+'@'+slot+'@'+i,type};let ts=near[Math.floor(r()*near.length)];
  if(type==='deliver'){if(ts===si)ts=SYS[si].links[Math.floor(r()*SYS[si].links.length)];const ks=Object.keys(Q.amount),k=ks[Math.floor(r()*ks.length)],[lo,hi]=Q.amount[k];
   m.k=k;m.n=Math.round(lo+r()*(hi-lo));m.site=marketDock(ts);m.rew=Math.round(m.n*BASEP[k]*(1+Q.deliver.margin+Q.deliver.perHop*h[ts])+Q.deliver.flat*h[ts])}
  else if(type==='clear'){m.site=sites(ts).find(x=>x.t==='pirate').id;m.rew=Q.clear.base+Q.clear.th*SYS[ts].th}
  else{m.site=sites(ts).find(x=>x.t==='relic').id;m.rew=Q.relic.base+Q.relic.th*SYS[ts].th}
  m.rew=Math.round(m.rew*repPay(facOf(si)));m.si=ts;m.xp=Q.xp.base+Q.xp.th*SYS[ts].th;out.push(m)}
 return out.filter(m=>!S.mtaken.includes(m.id))}
export function mComplete(m,why){S.missions=S.missions.filter(x=>x!==m);S.cr+=m.rew;gainXP(m.xp);const bs=parseInt(m.id);repWork(facOf(SYS[bs]?bs:m.si),BAL.rep.mission+BAL.rep.missionTh*SYS[m.si].th);S.stats.missions++;sfx('win');toast(`Mission complete: ${why} · +${fmt(m.rew)} cr`);refreshButtons();save()}
export function mEvent(type){for(const m of [...S.missions])if(m.type===type&&m.site===S.site)mComplete(m,type==='clear'?'den cleared':'relic recovered');if(type==='relic')repAdd('cov',BAL.rep.hack);storyEvent(type)}
export function mDeliver(){for(const m of [...S.missions]){if(m.type!=='deliver'||m.site!==S.site)continue;const have=Math.floor(S.cargo[m.k]||0);
 if(have>=m.n){S.cargo[m.k]-=m.n;if(S.cargo[m.k]<1e-6)delete S.cargo[m.k];mComplete(m,`${m.n} ${RES[m.k][0]} delivered`)}else toast(`Mission needs ${m.n} ${RES[m.k][0]} in your hold. You have ${have}.`)}}
export const isBoard=()=>G.docked&&(curSite.t==='station'||curSite.t==='trade');
