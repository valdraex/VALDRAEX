import {test,expect} from './edge-fixture.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {AxeBuilder} from '@axe-core/playwright';
const nav=(page,name)=>page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
const btn=(page,name)=>page.getByRole('button',{name,exact:true});
const checkErrors=page=>{const errors=[];page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});return errors};
test('Life OS responsive routes',async({page})=>{
  test.setTimeout(60000);
  const errors=checkErrors(page);
  await page.goto('/');
  for(const width of [1440,390,768,320]){
    await page.setViewportSize({width,height:width===1440?900:844});
    for(const name of ['Today','Week','Year','Trading','Notes','Me']){
      await nav(page,name);
      if(width>350&&width!==768)await page.screenshot({path:'test-results/'+name+width+'.png'});
      const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      expect.soft(over,name+' at '+width).toBeLessThanOrEqual(1);
    }
  }
  expect(errors).toEqual([]);
});
test('Life OS dashboard editing and portable data',async({page})=>{
  const errors=checkErrors(page);
  await page.clock.setFixedTime(new Date('2027-01-04T02:00Z'));
  await page.goto('/');
  await btn(page,'Edit top priorities').click();
  await page.getByLabel('Priority 1').fill('Finish lab');
  await btn(page,'Save').click();
  await btn(page,'Complete Finish lab').click();
  await page.reload();
  await btn(page,'Undo Finish lab').click();
  await nav(page,'Week');
  await page.getByLabel('Quick schedule').fill('Backtest NAS100 Tuesday 8am.');
  await btn(page,'Plan block').click();
  await expect(page.getByLabel('First date')).toHaveValue('2027-01-05');
  await btn(page,'Save').click();
  await expect(page.locator('.lx-slot')).toContainText('Backtest NAS100');
  await nav(page,'Year');
  await expect(page.locator('.lx-cell')).toHaveCount(365);
  await page.locator('.lx-cell').first().click();
  await page.keyboard.press('Escape');
  await nav(page,'Notes');
  await btn(page,'New note').click();
  await page.getByLabel('Markdown').fill('**Liquidity**');
  await btn(page,'Preview').click();
  await expect(page.locator('#lx-preview b')).toHaveText('Liquidity');
  await page.keyboard.press('Escape');
  await nav(page,'Me');
  await btn(page,'Forest').click();
  const [download]=await Promise.all([page.waitForEvent('download'),btn(page,'Backup JSON').click()]);
  await btn(page,'Restore').click();
  await page.locator('#lx-file').setInputFiles(await download.path());
  await expect(page.locator('#lx-info')).toContainText('records');
  await btn(page,'Save').click();
  await page.getByText('Return to original workspace',{exact:false}).click();
  await nav(page,'Notes');
  await expect(page.locator('#lx-list')).toContainText('Liquidity');
  expect(errors).toEqual([]);
});
test('portable file and motion',async({page})=>{
  const errors=checkErrors(page);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(pathToFileURL(resolve('release/VALDRAEX-Life-OS.html')).href);
  await expect(page.locator('.lx-ring')).toBeVisible();
  await nav(page,'Week');
  await nav(page,'Today');
  await expect(page.locator('.lx-enter')).toBeVisible();
  await page.emulateMedia({reducedMotion:'reduce'});
  await nav(page,'Me');
  await expect(page.locator('body')).toHaveAttribute('data-motion','minimal');
  expect(errors).toEqual([]);
});
test('dashboard accessibility',async({page})=>{
  await page.goto('/');
  await page.locator('.lx-ring').waitFor();
  const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(a.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])])).toEqual([]);
});
