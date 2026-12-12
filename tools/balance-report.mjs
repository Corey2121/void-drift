// Prints balance numbers computed from the game's own tables.
// Usage: node tools/balance-report.mjs
import {readFileSync} from 'node:fs';
// the tables live in the game's ES modules; read them as text so the browser-only code never runs here
const src=['data','economy'].map(m=>readFileSync(new URL(`../src/${m}.js`,import.meta.url),'utf8')).join('\n');
const grab=name=>{const mt=new RegExp(`(?:const |,)${name}=`).exec(src);if(!mt)throw new Error(name+' not found');const i=mt.index;let d=0,j=src.indexOf('=',i)+1;
 for(;j<src.length;j++){const c=src[j];if(c==='{'||c==='[')d++;else if(c==='}'||c===']'){d--;if(!d){j++;break}}}return src.slice(src.indexOf('=',i)+1,j)};
const ev=t=>Function(`return (${t})`)();
const B=ev(grab('BAL')),CLS=ev(grab('CLS')),SYS=ev(grab('SYS')),TIERC=ev(grab('TIERC')),CF=ev(grab('CF')),BASEP=ev(grab('BASEP'));
const f1=x=>x.toFixed(1),pad=(s,n)=>String(s).padEnd(n);
function ship(c,t,gun=0,sh=0){const k=CLS[c],m=1+B.tier.stat*(t-1);return{hp:k.hull*m+k.sh*m*(1+B.skill.shields*sh),dps:k.dmg*m*(1+B.skill.gunnery*gun)/B.gun.interval,rng:k.rng*(1+B.tier.rng*(t-1))}}
function enemy(th,role='raider'){const E=B.enemy,Q=B.roles[role],drone=th===0;const hp=(drone?E.hpDrone:E.hp+E.hpTh*th)*Q.hp,dmg=(drone?E.dmgDrone:E.dmg+E.dmgTh*th)*Q.dmg;return{hp,dps:dmg*E.acc/((E.cdMin+E.cdVar/2)*Q.cd)}}
// the player kills enemies in mix order; damage taken = the surviving enemies' dps over each kill
function fight(s,th,mix){const es=mix.map(r=>enemy(th,r));let taken=0,time=0;for(let i=0;i<es.length;i++){const tk=es[i].hp/s.dps;time+=tk;for(let j=i;j<es.length;j++)taken+=es[j].dps*tk}return{time,taken,left:s.hp-taken}}
const table=(title,mixes)=>{console.log('\n'+title);console.log(pad('system',14)+['miner','scout','war'].flatMap(c=>[1,2,3,4,5].map(t=>pad(c[0].toUpperCase()+t,7))).join(''));
 SYS.forEach(sy=>{const mix=mixes[sy.th];if(!mix.length)return;let row=pad(sy.n,14);for(const c of ['miner','scout','war'])for(let t=1;t<=5;t++){const r=fight(ship(c,t),sy.th,mix);row+=pad(r.left>0?Math.round(r.left):'LOST',7)}console.log(row+'  '+mix.join(' '))})};
table('DEN FIGHTS (no skills, no fittings, shield regen ignored): hull+shield left, or LOST',B.denMix);
table('AMBUSH FIGHTS (fleeing is usually the better choice in a hauler):',B.ambMix);
console.log('\nECONOMY');
const lab=B.base.lab*60;console.log(`Research lab: ${f1(lab)} SP/hour per level, ${f1(lab*5)} at level 5; offline catch-up at level 5 up to ${f1(lab*5*B.base.offlineCap/3600)} SP`);
console.log(`Skill tree total: ${6*15} SP. XP per SP: ${B.xp.perSP}. One full Burrow I hold (240 ore) = ${f1(240*B.xp.ore/B.xp.perSP)} SP`);
const price=(si,k)=>{const sy=SYS[si],q=B.market;let m;if(k==='sal')m=q.salSafe-q.salTh*sy.th;else if(k==='rel')m=q.relSafe-q.relTh*sy.th;else m=q.scarcity[Math.min(3,sy.ores.filter(o=>o===k).length)];if(sy.post&&sy.post.pm[k])m*=sy.post.pm[k];return Math.round(BASEP[k]*m)};
console.log('\nBest trade route per good (mid-drift prices; drift can add or remove up to '+Math.round(B.market.drift*100)+'% each side):');
for(const k of Object.keys(BASEP)){let best=null;SYS.forEach((a,i)=>SYS.forEach((b,j)=>{if(i===j)return;const buy=Math.ceil(price(i,k)*(1+B.market.spread)),sell=price(j,k),m=(sell-buy)/buy;if(!best||m>best.m)best={a:a.n,b:b.n,buy,sell,m}}));
 console.log(`  ${pad(k,4)} buy in ${pad(best.a,13)} at ${pad(best.buy,4)} sell in ${pad(best.b,13)} at ${pad(best.sell,4)} margin ${Math.round(best.m*100)}%`)}
console.log('\nSHIPS: hull value and insurance');
for(const c of Object.keys(CLS))console.log('  '+pad(CLS[c].n,8)+[1,2,3,4,5].map(t=>{const v=Object.entries(TIERC[t-1]).reduce((a,[k,x])=>a+x*CF[c]*BASEP[k],0);return `T${t} ${Math.round(v)} (ins ${Math.round(v*B.insurance.cost)})`}).join('  '));
// the Maw: escorts first, then the Sovereign while its two escort waves join in; it fires throughout.
// Assumes Overcharge is used whenever it's ready and half the lances land; ignores shield regeneration, missiles,
// fittings and dodging (all help the player), so it errs on the hard side.
{const M=B.maw,mix=['heavy','interceptor','heavy','interceptor','heavy','interceptor','disruptor'];
 console.log('\nThe Maw Sovereign at tier V, Gunnery 5 and Shield ops 5: hit points left (LOST = destroyed), fight length');
 for(const c of Object.keys(CLS)){const s=ship(c,5,5,5),boss=enemy(4,'sovereign'),es=mix.map(r=>enemy(4,r));let taken=0,time=0;
  for(let i=0;i<es.length;i++){const tk=es[i].hp/s.dps;time+=tk;for(let j=i;j<es.length;j++)taken+=es[j].dps*tk;taken+=boss.dps*tk}
  const bt=boss.hp/s.dps;time+=bt;taken+=boss.dps*bt;const k=CLS[c];taken-=(1+Math.floor(time/25))*.6*k.sh*(1+B.tier.stat*4)*(1+B.skill.shields*5);taken+=Math.floor(time/(M.lanceEvery+M.lanceCharge))*M.lance*.5;
  console.log('  '+pad(CLS[c].n,8)+pad(s.hp-taken>0?Math.round(s.hp-taken):'LOST',7)+Math.round(time)+' s')}}
