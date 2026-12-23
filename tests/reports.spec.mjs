import {test,expect} from './edge-fixture.mjs';
import {AxeBuilder} from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

test('Reports, keyboard selection, journal filter and CSV',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2027-03-14T07:00Z'));
  await page.setViewportSize({width:1280,height:810});
  await page.goto('/');
  await page.evaluate(()=>{
    const put=(k,v)=>localStorage.setItem('valdraex.v1.device.'+k,JSON.stringify(v));
    for(let i=0;i<6;i++){
      const m=new Date(Date.UTC(2027,2-i,1)).toISOString().slice(0,7);
      for(let day=1;day<=(i===0?13:20+i);day++){
        const key=m+'-'+String(day).padStart(2,'0');
        put('life~'+key,{habits:['Walk','Study','Read','Meditate'],h0:true,h1:day%3!==0,h2:i!==2,h3:day%2===0});
      }
    }
    for(const id of ['A','B']){
      put('account~'+id,{id,name:'Test '+id});
      put('trade~'+id,{id,date:'2027-03-04',account:id,time:'09:20',kind:'Actual',pnl:id==='A'?20:-5,rules:'Followed'});
    }
  });
  await page.reload();
  await page.goto('/os/index.html#reports');
  await expect(page.locator('.rp-column')).toHaveCount(6);
  await page.screenshot({path:'test-results/Report.png'});
  await expect(page.locator('.rp-trades .rp-number')).toHaveText('$15');
  await page.locator('#rp-account').selectOption('A');
  await expect(page.locator('.rp-trades .rp-number')).toHaveText('$20');
  await page.locator('.rp-column').nth(4).press('Enter');
  await expect(page.locator('.rp-lead h2')).toContainText('February');
  await expect(page.locator('.rp-row[aria-pressed=true]')).toContainText('Feb 27');
  await page.locator('button.rp-row').first().click();
  await expect(page.locator('.rp-split h2')).toHaveText('March');
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('.rp-export').click()]);
  const csv=await readFile(await file.path(),'utf8');
  expect(csv.split('\r\n')).toHaveLength(7);
  expect(csv.trim().endsWith(',20')).toBeTruthy();
  await page.getByRole('button',{name:'Previous six months'}).click();
  await expect(page.locator('.rp-lead')).toContainText('September');
  await page.getByRole('button',{name:'Current',exact:true}).click();
  await page.getByRole('button',{name:'Switch light or dark mode'}).click();
  await page.screenshot({path:'test-results/Night.png'});
  await page.reload();await expect(page.locator('.rp-grid')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/lx-paper/);
  await page.getByRole('button',{name:'Today',exact:true}).click();
  await expect(page).not.toHaveURL(/#reports/);
  expect(errors).toEqual([]);
});
test('responsive report and direct offline route',async({page})=>{
  await page.goto(pathToFileURL(resolve('release/VALDRAEX-Life-OS.html')).href+'#reports');
  await expect(page.locator('.rp-grid')).toBeVisible();
  for(const width of [1440,960,768,390,320]){
    await page.setViewportSize({width,height:844});
    await page.screenshot({path:'test-results/Report'+width+'.png',fullPage:true});
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  }
});
test('reports accessibility',async({page})=>{
  await page.goto('/os/index.html#reports');
  await page.locator('.rp-grid').waitFor();
  const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(a.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])])).toEqual([]);
});
