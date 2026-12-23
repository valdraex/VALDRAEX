import {test,expect} from './edge-fixture.mjs';
test.beforeEach(async({page})=>{await page.addInitScript(()=>sessionStorage.setItem('valdraex.classic','1'))});
import {readFile,mkdir} from 'node:fs/promises';
const folder='release/journal-qa';
for (const [width,height] of [[1440,900],[390,844]]) {
  test('Returning journal and account isolation at '+width+' px',async({page})=>{
    await mkdir(folder,{recursive:true});await page.setViewportSize({width,height});
    const old={id:'legacy-one',account:'acct-A',date:'2026-12-11',time:'20:00',instrument:'QA NAS',pnl:50,fees:5,risk:20,model:'Sweep'};
    const account={id:'acct-A',name:'QA evaluation',size:5000,daily:1,per:1,loss:2,dd:5,max:3};
    await page.addInitScript(({old,account})=>{
      if(localStorage.getItem('qa-seeded'))return;
      for(const [k,v] of Object.entries({'account~acct-A':account,'account~acct-B':{...account,id:'acct-B',name:'QA second account'},'trade~legacy-one':old})){
        localStorage.setItem('valdraex.v1.device.'+k,JSON.stringify(v));
      }
      localStorage.setItem('qa-seeded','1');
    },{old,account});
    const baseline=await readFile('release/VALDRAEX-Alarm.html','utf8');
    await page.route('**/baseline-journal.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:baseline}));
    const open=async url=>{
      await page.goto(url);
      const cover=page.locator('#cover[open] .embark');
      await page.locator('h1').first().waitFor();
      if(await cover.count())await cover.click();
      await page.locator('[data-act=nav][data-arg=Trading]').first().click();
      await expect(page.locator('body')).toHaveAttribute('data-page','Trading');
    };
    await open('/baseline-journal.html');await page.screenshot({path:folder+'/before-'+width+'.png'});
    await open('/os/index.html');await page.locator('#deskDate').fill('2026-12-11');await page.locator('#deskDate').dispatchEvent('change');
    await page.locator('#deskAccount').selectOption('acct-A');await expect(page.locator('#tradeRows')).toContainText('QA NAS');
    await page.locator('#deskAccount').selectOption('acct-B');await expect(page.locator('#tradeRows')).not.toContainText('QA NAS');
    await page.locator('#deskAccount').selectOption('acct-A');await page.locator('[data-act=tradeDetails]').first().click();
    await expect(page.locator('dialog[open]')).toContainText('$45.00');await page.locator('#close').click();
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await page.screenshot({path:folder+'/after-'+width+'.png'});
    await page.locator('[data-act=section][data-arg=Premarket]').click();
    await page.locator('[data-act=editPlan]').first().click();
    await page.locator('dialog [name=trigger]').fill('Retest draft');
    await page.locator('#close').click();
    await page.locator('[data-act=editPlan]').first().click();
    await expect(page.locator('dialog [name=trigger]')).toHaveValue('Retest draft');
    await page.locator('#close').click();
    await page.reload();const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('valdraex.v1.device.trade~legacy-one')));
    expect(stored).toEqual(old);
  });
}
