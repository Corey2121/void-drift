// Cloud saves across three devices sharing one fake claude.ai account.
import {test,expect} from '@playwright/test';
import {load,pilot,until} from './helpers.js';

const DOC='data/users/u1/save';
const mock=()=>{
  const ref=p=>({set:async d=>{await window.__put(p,JSON.stringify(d))},
    onSnapshot(next){let last;const tick=async()=>{const v=await window.__get(p);if(v!==last){last=v;next({exists:v!=null,data:()=>v&&JSON.parse(v),metadata:{fromCache:false,hasPendingWrites:false}})}};tick();const iv=setInterval(tick,400);return()=>clearInterval(iv)}});
  window.claude={use:async n=>n==='db'?{doc:ref}:n==='user'?{id:async()=>'u1'}:null};
};

test('cloud saves sync, ask on conflict, and hold for a new pilot',async({browser})=>{
  test.setTimeout(180_000);
  const store={};const cloud=()=>store[DOC]&&JSON.parse(store[DOC]);const devs=[];
  const device=async save=>{const ctx=await browser.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
    await p.exposeFunction('__put',(k,v)=>{store[k]=v});await p.exposeFunction('__get',k=>store[k]??null);await p.addInitScript(mock);
    const g=await load(p,save);await p.waitForTimeout(1200);devs.push(g);return g};
  const base=pilot({ships:[{c:'war',t:2}],sk:{gunnery:2},stats:{ore:500,kills:3,hacks:0,trades:0,missions:0},cr:2000});

  // A: first device uploads to an empty cloud
  const d1=await device(base);await d1.page.click('#go');
  expect(await until(()=>cloud(),10_000)).toBeTruthy();
  const dev1=cloud().dev;

  // B: a fresh device picks the cloud save up
  const d2=await device(null);
  expect(await until(async()=>(await d2.st())?.cr===2000,10_000)).toBeTruthy();
  await d2.page.click('#go');await d2.page.click('#cfg');
  await expect(d2.page.locator('#shB')).toContainText('Saved to your claude.ai account');

  // C: device 2 changes progress; device 1 is asked which save to use
  const s2=await d2.st();s2.cr=99999;s2.ships.push({c:'scout',t:3});
  await d2.page.fill('#impT','VD1.'+Buffer.from(JSON.stringify(s2)).toString('base64'));
  await d2.page.click('[data-a="cl:imp"]');await d2.page.click('[data-a="cl:ok"]');
  expect(await until(()=>cloud().dev!==dev1&&JSON.parse(cloud().save).cr===99999,10_000)).toBeTruthy();
  await expect(d1.page.locator('#cq')).toHaveClass(/open/,{timeout:10_000});
  await d1.page.click('#cqUse');
  expect(await until(async()=>(await d1.st()).cr===99999,5_000)).toBeTruthy();
  expect((await d1.st()).ships).toHaveLength(2);

  // D: a device with its own unsynced progress is asked, and keeps its own
  const d3=await device({...base,cr:4242,stats:{...base.stats,ore:9000}});
  await expect(d3.page.locator('#cq')).toHaveClass(/open/,{timeout:10_000});
  await d3.page.click('#cqKeep');
  expect(await until(()=>JSON.parse(cloud().save).cr===4242,10_000)).toBeTruthy();

  // E: starting a new pilot holds uploads instead of overwriting the cloud
  await d3.page.click('#reset');await d3.page.click('#reset');await d3.page.click('#go');await d3.page.click('#cfg');
  await expect(d3.page.locator('#shB')).toContainText('You started a new pilot');
  await d3.page.waitForTimeout(1000);
  expect(JSON.parse(cloud().save).cr).toBe(4242);

  for(const d of devs)d.noErrors();
});
