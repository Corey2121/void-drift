import {test,expect} from '@playwright/test';
import {open,pilot} from './helpers.js';
import fs from 'node:fs';

const rich=pilot({cargo:{zyr:12},stores:{haven:{fer:300},base:{}},mods:{rail:1},sk:{mining:2,gunnery:3,shields:0,hacking:1,navigation:1,engineering:2},sp:3,xp:40,
  ships:[{c:'miner',t:1},{c:'war',t:3,fit:['rail',null,null],p:6}],cur:1,site:'2:1',
  base:{site:'0:2',n:'<img src=x onerror=alert(1)>',m:{hub:2,ref:1,yard:0,lab:0,def:0}},
  stats:{ore:4200,kills:33,hacks:4,trades:9,missions:2},cr:12345,paints:[0,6]});

test('save code moves a pilot to a new device',async({browser})=>{
  const a=await browser.newPage();const g1=await open(a,rich);
  await a.click('#cfg');await a.click('[data-a="cl:code"]');
  const code=await a.inputValue('#expT');expect(code).toMatch(/^VD1\./);
  g1.noErrors();await a.close();

  const b=await browser.newPage();const g2=await open(b,null);
  await b.click('#cfg');
  await b.fill('#impT','garbage');await b.click('[data-a="cl:imp"]');
  await expect(b.locator('#toasts')).not.toBeEmpty();
  await b.fill('#impT',code);await b.click('[data-a="cl:imp"]');
  await expect(b.locator('#shB')).toContainText('The imported save has');
  await b.click('[data-a="cl:ok"]');await b.waitForTimeout(500);
  const s=await g2.st();
  expect(s.cr).toBe(12345);expect(s.ships.map(x=>x.c+x.t)).toEqual(['miner1','war3']);expect(s.site).toBe('2:1');
  await expect(b.locator('#sysN')).toHaveText('Ashfall');
  await b.click('#shX');await b.click('[data-s="base"]');
  expect(await b.locator('#shB img').count()).toBe(0); // base name shown as text, not markup
  g2.noErrors();
});

test('save file import',async({page},info)=>{
  const f=info.outputPath('save.json');fs.writeFileSync(f,JSON.stringify({...rich,cr:777}));
  const g=await open(page,null);
  await page.click('#cfg');await page.setInputFiles('#impF',f);
  await page.click('[data-a="cl:ok"]');await page.waitForTimeout(300);
  expect((await g.st()).cr).toBe(777);
  g.noErrors();
});
