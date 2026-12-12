import {test,expect} from '@playwright/test';
import {open,pilot,until} from './helpers.js';

const base=o=>pilot({sk:{gunnery:3},ships:[{c:'war',t:3,fit:[null,null,null]}],...o});

test('take every contract on a board',async({page})=>{
  const g=await open(page,base());
  await page.click('#ctx');await page.click('[data-a="mis"]');
  const n=await page.locator('[data-a^="mtake:"]').count();
  expect(n).toBe(3);
  for(let i=0;i<n;i++)await page.click('[data-a^="mtake:"]:not([disabled])');
  expect((await g.st()).missions).toHaveLength(3);
  await expect(page.locator('#shB')).toContainText('taken every contract');
  g.noErrors();
});

test('deliver and clear missions complete',async({page})=>{
  test.setTimeout(180_000);
  const dm={id:'x@1@0',type:'deliver',k:'cob',n:50,site:'1:7',si:1,rew:1500,xp:60};
  const cm={id:'x@1@1',type:'clear',site:'0:7',si:0,rew:150,xp:30};
  const g=await open(page,base({site:'1:7',cargo:{cob:60},missions:[dm,cm]}));
  await page.click('#ctx');await page.waitForTimeout(400);
  let s=await g.st();expect(s.cr).toBe(2000);expect(s.cargo.cob||0).toBe(10);expect(s.missions).toHaveLength(1);expect(s.stats.missions).toBe(1);
  await page.click('#shX');await page.click('[data-s="map"]');
  await expect(page.locator('#shB')).toContainText('Clear the rogue drone nest');
  await page.click('[data-a="mis"]');await page.locator('.card',{hasText:'Clear the rogue'}).locator('[data-a^="mjump:"]').click();
  await expect(page.locator('#sysN')).toHaveText(/Halcyon/,{timeout:15_000});
  await page.waitForTimeout(1000);await page.click('[data-s="map"]');await page.waitForTimeout(200);await page.click('[data-a="mis"]');await page.waitForTimeout(200);await page.locator('.card',{hasText:'Clear the rogue'}).locator('[data-a^="mgo:"]').click();
  await expect(page.locator('#siteN')).toContainText('drone',{timeout:15_000});
  await page.dispatchEvent('#aFire','pointerdown');
  expect(await until(async()=>(await g.st()).stats.missions===2,60_000)).toBeTruthy();
  s=await g.st();expect(s.missions).toHaveLength(0);
  g.noErrors();
});
