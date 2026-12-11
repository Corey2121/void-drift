import {test,expect} from '@playwright/test';
import {open,pilot,until} from './helpers.js';

const sk={mining:0,gunnery:2,shields:0,hacking:0,navigation:0,engineering:1};
const base=o=>pilot({sk,stores:{haven:{fer:30},base:{}},cr:5000,...o});

test('shipyard broker, paints, market intel and settings',async({page})=>{
  const g=await open(page,base());
  await page.click('#ctx');await page.click('[data-a="tab:yard"]');
  await page.click('[data-a="build:miner:1"]');
  let s=await g.st();expect(s.ships).toHaveLength(2);expect(s.cr).toBeLessThan(5000);
  const cr=s.cr;
  await page.click('[data-a="tab:ship"]');await page.click('[data-a="paint:1"]');
  s=await g.st();expect(s.paints).toContain(1);expect(s.ships[s.cur].p).toBe(1);expect(s.cr).toBeLessThan(cr);
  await page.click('[data-a="mkt"]');await page.click('[data-a="intel"]');
  expect(await page.locator('.intel tr').count()).toBeGreaterThan(1);
  await page.click('#shX');await page.click('#cfg');await page.click('[data-a="fx:low"]');
  expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('voiddrift.prefs'))).fx).toBe('low');
  g.noErrors();
});

test('field repair',async({page})=>{
  const g=await open(page,base({site:'0:3',hp:{h:40,s:80}}));
  await page.click('[data-s="ship"]');await page.click('[data-a="rep"]');
  const s=await g.st();expect(s.cr).toBeLessThan(5000);expect(s.hp==null||s.hp.h>40).toBe(true);
  g.noErrors();
});

test('relic hacking opens the breach puzzle',async({page})=>{
  const g=await open(page,base({site:'4:5',ships:[{c:'scout',t:3}],sk:{...sk,hacking:5}}));
  await page.keyboard.press('h');
  await expect(page.locator('#hack')).toHaveClass(/open/,{timeout:20_000});
  await page.click('#hg button.a');
  g.noErrors();
});

test('mining fills the hold',async({page})=>{
  const g=await open(page,base({site:'0:5'}));
  await page.keyboard.press('f');
  expect(await until(async()=>(await g.st()).stats.ore>100,20_000)).toBeTruthy();
  g.noErrors();
});

test('combat kills drones',async({page})=>{
  const g=await open(page,base({site:'0:7',ships:[{c:'war',t:3}],sk:{...sk,gunnery:3}}));
  await page.dispatchEvent('#aFire','pointerdown');
  expect(await until(async()=>(await g.st()).stats.kills>9,40_000)).toBeTruthy();
  g.noErrors();
});

test('warp disruptor scrambles the warp drive',async({page})=>{
  const g=await open(page,pilot({ships:[{c:'war',t:4,fit:[null,'booster','plates']}],site:'3:5'}));
  await expect(page.locator('#scr')).toBeVisible({timeout:15_000});
  await page.click('[data-s="map"]');await page.click('[data-a="warp:3:0"]');
  await expect(page.locator('#toasts')).toContainText('Warp scrambled');
  g.noErrors();
});
