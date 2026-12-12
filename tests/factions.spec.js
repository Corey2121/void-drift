// Factions, the story and the Maw (issue #21).
import {test,expect} from '@playwright/test';
import {open,pilot,until} from './helpers.js';

const rep=(o={})=>({con:0,com:0,cov:0,...o});

test('a story dock step completes and shows the chapter dialog',async({page})=>{
  const g=await open(page,pilot({site:'5:8',story:1}));
  await page.click('#ctx');
  await expect(page.locator('#story')).toHaveClass(/open/);
  await expect(page.locator('#stH')).toHaveText('The archivists');
  await expect(page.locator('#stN')).toContainText('Take back the decoder');
  let s=await g.st();expect(s.story).toBe(2);expect(s.cr).toBe(700);expect(s.rep.con).toBe(3);
  await page.click('#stGo');
  await expect(page.locator('#story')).not.toHaveClass(/open/);
  await page.click('[data-a="mis"]');
  await expect(page.locator('.card.story')).toContainText('Take back the decoder');
  await expect(page.locator('.card.story')).toContainText('Tarsis Reach');
  g.noErrors();
});

test('a story delivery needs the goods in your hold',async({browser})=>{
  const a=await browser.newPage(),g1=await open(a,pilot({site:'2:7',story:3,cargo:{zyr:20}}));
  await a.click('#ctx');
  await expect(a.locator('#toasts')).toContainText('bring 40 Zyrium');
  expect((await g1.st()).story).toBe(3);g1.noErrors();await a.close();
  const b=await browser.newPage(),g2=await open(b,pilot({site:'2:7',story:3,cargo:{zyr:45}}));
  await b.click('#ctx');
  await expect(b.locator('#stH')).toHaveText('Recharge the decoder');
  const s=await g2.st();expect(s.story).toBe(4);expect(s.cargo.zyr).toBe(5);expect(s.rep.com).toBe(6);
  g2.noErrors();
});

test('the Next line follows the story',async({page})=>{
  const g=await open(page,pilot({story:2,base:{site:'0:2',n:'Home',m:{hub:1,ref:0,yard:1,lab:0,def:0}},ships:[{c:'war',t:2,fit:['rail',null]}],
    stats:{ore:500,kills:5,hacks:1,trades:1,missions:1}}));
  await expect(page.locator('#obj')).toContainText('Story: Take back the decoder');
  g.noErrors();
});

test('missions raise standing with the board and lower its rival',async({page})=>{
  const dm={id:'1:7@1@0',type:'deliver',k:'cob',n:50,site:'1:7',si:1,rew:1500,xp:60};
  const g=await open(page,pilot({site:'1:7',cargo:{cob:60},missions:[dm]}));
  await page.click('#ctx');await page.waitForTimeout(300);
  const s=await g.st();expect(s.stats.missions).toBe(1);
  expect(s.rep.con).toBe(6); // 4 + 2 per threat level of the target system (Tarsis Reach is threat 1)
  expect(s.rep.cov).toBeCloseTo(-2.4);
  g.noErrors();
});

test('killing raiders pleases the Concord and angers the Covenant',async({page})=>{
  const g=await open(page,pilot({site:'1:5',sk:{gunnery:3},ships:[{c:'war',t:3}]}));
  await page.dispatchEvent('#aFire','pointerdown');
  expect(await until(async()=>(await g.st()).stats.kills>9,40_000)).toBeTruthy();
  const s=await g.st();expect(s.rep.con).toBeGreaterThan(0);expect(s.rep.cov).toBeLessThan(0);
  g.noErrors();
});

test('a Hostile faction closes its mission boards',async({page})=>{
  const g=await open(page,pilot({rep:rep({con:-40})}));
  await page.click('#ctx');await page.click('[data-a="mis"]');
  await expect(page.locator('#shB')).toContainText("won't offer you work");
  expect(await page.locator('[data-a^="mtake:"]').count()).toBe(0);
  await expect(page.locator('#shB')).toContainText('Hostile');
  g.noErrors();
});

test('standing unlocks the faction hull and paint',async({browser})=>{
  const rich={cr:50000,stores:{haven:{fer:5000,cob:5000,zyr:2000,vst:500,sal:500,rel:200},base:{}}};
  const a=await browser.newPage(),g1=await open(a,pilot({...rich,rep:rep({con:30})}));
  await a.click('#ctx');await a.click('[data-a="tab:yard"]');
  await expect(a.locator('.card',{hasText:'Bulwark'})).toContainText('needs Trusted with the Haven Concord');
  await expect(a.locator('[data-a="build:bulwark:1"]')).toBeDisabled();
  g1.noErrors();await a.close();

  const b=await browser.newPage(),g2=await open(b,pilot({...rich,rep:rep({con:85})}));
  await b.click('#ctx');await b.click('[data-a="tab:yard"]');
  await b.click('[data-a="build:bulwark:1"]');
  let s=await g2.st();expect(s.ships.map(x=>x.c)).toContain('bulwark');
  await b.click('[data-a="tab:ship"]');
  const concord=await b.locator('[data-a^="paint:"]',{hasText:'Concord'}).getAttribute('data-a');
  await b.click(`[data-a="${concord}"]`);
  s=await g2.st();expect(s.ships[s.cur].p).toBe(+concord.split(':')[1]);
  await expect(b.locator('[data-a^="paint:"]',{hasText:'Abyssal'})).toBeDisabled();
  g2.noErrors();
});

test('the Maw only appears on the map once the story reaches it',async({browser})=>{
  const a=await browser.newPage(),g1=await open(a,pilot({site:'8:0',story:2}));
  await a.click('[data-s="map"]');
  await expect(a.locator('#shB')).not.toContainText('The Maw');
  g1.noErrors();await a.close();
  const b=await browser.newPage(),g2=await open(b,pilot({site:'8:0',story:8}));
  await b.click('[data-s="map"]');
  await expect(b.locator('.site',{hasText:'The Maw'})).toContainText('story');
  g2.noErrors();
});

test('the Maw Sovereign charges its lance and drops its rewards',async({page})=>{
  test.setTimeout(240_000);
  const sk={mining:0,gunnery:5,shields:5,hacking:0,navigation:1,engineering:4};
  const g=await open(page,pilot({site:'8:7',story:8,sk,ships:[{c:'bulwark',t:5,fit:['rail','aegis','rail','rail','booster']}]}));
  await expect(page.locator('#marks')).toContainText('Maw Sovereign');
  await page.dispatchEvent('#aFire','pointerdown');
  let lance=false;
  const won=await until(async()=>{
    const ts=await page.textContent('#toasts');
    if(ts.includes('charging its lance')){lance=true;await page.dispatchEvent('#aBoost','pointerdown')} // dodge it
    await page.dispatchEvent('#aOver','pointerdown'); // Overcharge whenever it's ready
    return (await g.st()).maw.kills===1},200_000,500);
  expect(lance).toBe(true);
  expect(won).toBeTruthy();
  await expect(page.locator('#stH')).toHaveText('Into the Maw');
  const s=await g.st();
  expect(s.story).toBe(9);expect(s.mods.heart).toBeGreaterThanOrEqual(1);expect(s.stores.haven.vst).toBeGreaterThanOrEqual(40);
  g.noErrors();
});
