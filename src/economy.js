// Market prices and the credit sinks built on them.
import './save.js'; // load order: see README, "Code layout"
import {PI,fmt,hash} from './util.js';
import {SYS,BAL} from './data.js';
import {S,ST,afford,pay} from './save.js';
import {sfx} from './audio.js';
import {ents} from './world.js';
import {toast} from './tutorial.js';
/* ---------- market ---------- */
export const BASEP={fer:8,cob:20,zyr:55,vst:150,sal:30,rel:120};
export function price(si,k,t=Date.now()){const sy=SYS[si],q=BAL.market;let m;if(k==='sal')m=q.salSafe-q.salTh*sy.th;else if(k==='rel')m=q.relSafe-q.relTh*sy.th;else m=q.scarcity[Math.min(3,sy.ores.filter(o=>o===k).length)];if(sy.post&&sy.post.pm[k])m*=sy.post.pm[k];
 const ph=hash(si+k)%1000/1000*PI*2;return Math.max(1,Math.round(BASEP[k]*m*(1+q.drift*Math.sin(t/q.period*PI*2+ph))))}
export const cargoValue=()=>Object.entries(S.cargo).reduce((a,[k,v])=>a+v*BASEP[k],0);
export const ambushChance=si=>{const c=BAL.ambush.chance[SYS[si].th];return c?Math.min(BAL.ambush.max,c+cargoValue()*BAL.ambush.perCr):0};
export const buyP=(si,k)=>Math.ceil(price(si,k)*(1+BAL.market.spread));
// the broker covers missing build materials at this system's buy price plus a markup
export const brokerP=k=>Math.ceil(buyP(S.sys,k)*(1+BAL.credits.broker));
export function shortOf(c,bag){const o={};for(const[k,v]of Object.entries(c)){const n=v-Math.floor(bag&&bag[k]||0);if(n>0)o[k]=n}return o}
export const shortCr=(c,bag)=>Object.entries(shortOf(c,bag)).reduce((a,[k,n])=>a+n*brokerP(k),0);
export function payCr(c,bag){if(!bag)return false;if(afford(c,bag)){pay(c,bag);return true}const cr=shortCr(c,bag);if(S.cr<cr)return false;
 for(const[k,n]of Object.entries(shortOf(c,bag)))bag[k]=(bag[k]||0)+n;S.cr-=cr;pay(c,bag);sfx('coin');toast(`Broker supplied the missing materials for ${fmt(cr)} cr`);return true}
export const intel=()=>S.intel>Date.now();
export const repCost=()=>Math.ceil(Math.max(0,ST.hull-S.hp.h)*BAL.credits.repair);
export const hot=()=>ents.some(e=>e.k==='enemy'&&e.agg);
export const trend=(si,k)=>price(si,k)-price(si,k,Date.now()-90000);
