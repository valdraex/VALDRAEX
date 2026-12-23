import {test, expect} from './edge-fixture.mjs';
test.beforeEach(async({page})=>{await page.addInitScript(()=>sessionStorage.setItem('valdraex.classic','1'))});
import {AxeBuilder} from '@axe-core/playwright';
import sharp from 'sharp';

test('Gaming alarm rings once with the panel closed and page hidden, then stays dismissed', async ({page})=>{
  await page.setViewportSize({width:320,height:750});
  const start = Date.parse('2026-12-11T04:47:15Z');
  await page.clock.setFixedTime(start);
  await page.goto('/');
  await page.getByRole('button',{name:'Enter dashboard'}).click();
  await page.evaluate(()=>{
    window.alertsSent = [];
    Object.defineProperty(window.Notification,'permission',{value:'granted'});
    Object.defineProperty(navigator.serviceWorker,'getRegistration',{value: async()=>({
      active:true, showNotification:(title, options)=>window.alertsSent.push([title,options])
    })});
    // Observe the real audio signal without sending it to the speakers.
    window.bells=[];
    window.AudioContext=class extends AudioContext {
      constructor(){
        super();
        this.meter=this.createAnalyser();
        const silent=this.createGain();
        silent.gain.value=0;
        this.meter.connect(silent).connect(super.destination);
        window.bells.push(this);
      }
      get destination(){return this.meter}
    };
  });
  const sound = ()=>page.evaluate(()=>{
    const meter=window.bells.at(-1)?.meter;
    if(!meter)return 0;
    const data=new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(data);
    return Math.max(...data);
  });
  const button=name=>page.getByRole('button',{name,exact:true});
  await button('Focus').click();
  await page.selectOption('#focus-topic','gaming');
  await button('5 min').click();
  await button('Test sound').click();
  await expect.poll(sound).toBeGreaterThan(.01);
  await button('Start focus').click();
  await expect(page.locator('.focus-panel h3')).toHaveText('Gaming');
  await button('Pause').click();
  expect(await page.evaluate(()=>window.bells.every(x=>x.state==='closed'))).toBe(true);
  await button('Resume').click();
  await page.keyboard.press('Escape');
  await page.evaluate(()=>Object.defineProperty(document,'hidden',{value:true}));
  await page.clock.setFixedTime(start+300000);
  await expect(button('Stop alarm')).toBeVisible();
  await expect.poll(sound).toBeGreaterThan(.01);
  expect((await page.locator('.focus-alarm').boundingBox()).height).toBeLessThan(100);
  expect(await page.evaluate(()=>window.alertsSent.length)).toBe(1);
  if(process.env.VX_UI_SHOTS)await page.screenshot({path:'release/Alarm-320.png'});
  await button('Stop alarm').click();
  expect(await page.evaluate(()=>window.bells.every(x=>x.state==='closed'))).toBe(true);
  await page.reload();
  await expect(page.locator('.session-chip')).toContainText('Finished');
  await expect(page.locator('.focus-alarm')).toHaveCount(0);
});

test('Alarm respects mute, reset, existing edits and iPhone setup',async({page})=>{
  const start = Date.parse('2026-12-11T04:47:15Z');
  await page.clock.setFixedTime(start);
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:'iPhone'}));
  await page.goto('/');
  const button=name=>page.getByRole('button',{name,exact:true});
  await button('Enter dashboard').click();
  await button('Focus').click();
  await button('Alarm on').click();
  await button('5 min').click();
  await button('Start focus').click();
  await expect(page.locator('[data-clock]')).toHaveAttribute('href','shortcuts://run-shortcut?name=VALDRAEX%20Timer&input=text&text=300');
  await page.clock.setFixedTime(start+45000);
  await expect(page.locator('[data-clock]')).toHaveAttribute('href',/text=255$/);
  await expect(page.locator('.clock-help')).toContainText('VALDRAEX Timer');
  page.once('dialog',d=>d.accept());
  await button('Reset').click();
  await expect(button('Alarm off')).toBeVisible();
  await expect(page.locator('.session-chip')).toBeHidden();
  await button('5 min').click();
  await button('Start focus').click();
  if(process.env.VX_UI_SHOTS)await page.screenshot({path:'release/Alarm-iOS.png'});
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('analytics');
  await page.clock.setFixedTime(start+345000);
  await expect(button('Dismiss')).toBeVisible();
  await expect(button('Stop alarm')).toHaveCount(0);
  await button('Dismiss').click();
  await expect(page.getByRole('searchbox')).toHaveValue('analytics');
});

test('each of the 32 icon tiles contains visible artwork', async () => {
  for (const sheet of ['relics', 'emblems']) {
    const atlas = sharp('public/os/' + sheet + '.webp');
    const {width,height,hasAlpha} = await atlas.metadata();
    expect(hasAlpha).toBe(true);
    expect(width).toBe(height);
    expect(width % 4).toBe(0);
    const size = width / 4;
    for (let i = 0; i < 16; i++) {
      const alpha = await atlas.clone()
        .extract({left: (i%4)*size, top: Math.floor(i/4)*size, width: size, height: size})
        .extractChannel('alpha').raw().toBuffer();
      expect(alpha.some(a => a > 200), sheet + ' tile ' + i).toBe(true);
    }
  }
});

for (const width of [320, 390, 1440]) {
  test('Protocol navigation and accessibility at ' + width + 'px', async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({width, height: 844});
    await page.goto('/');
    await page.getByRole('button', {name:'Enter dashboard'}).click();
    const nav = page.getByRole('navigation', {name:'Workspace'});
    const protocols = nav.getByRole('button', {name:'Protocols',exact:true});
    await protocols.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading',{name:'Daily protocols'})).toBeVisible();
    await expect(protocols).toHaveAttribute('aria-current','page');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect(page.locator('.routine-tools button .relic')).toHaveCount(3);
    const buttons = nav.locator('button:visible');
    await expect(buttons).toHaveCount(width < 741 ? 5 : 9);
    const clipped = await buttons.evaluateAll(items => items
      .filter(item => item.querySelector('i').offsetWidth < 32 ||
        item.querySelector('span').getBoundingClientRect().width > item.clientWidth + 1)
      .map(item => item.innerText));
    expect(clipped).toEqual([]);
    await page.locator('.quest summary').first().press('Enter');
    await expect(page.locator('.quest[open] .quest-detail')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const scan = await new AxeBuilder({page})
      .include('nav').include('.routine-tools').include('.quest[open]')
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(scan.violations.map(v => ({rule:v.id, targets:v.nodes.map(n => n.target)}))).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for(const width of [320,390,768,1440]){
  test('Focus and quick access at '+width+'px',async({page})=>{
    const issues=[];
    page.on('pageerror',e=>issues.push(e.message));
    page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,180))});
    const mobile=width<741;
    const screenshot=async name=>{
      if(process.env.VX_UI_SHOTS) await page.screenshot({path:'release/'+name+'-'+width+'.png',animations:'disabled'});
    };
    const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1))).toBe(true);
    const button=name=>page.getByRole('button',{name,exact:true});
    await page.setViewportSize({width,height:mobile?844:940});
    await page.clock.setFixedTime(new Date('2026-12-11T04:47:15Z'));
    await page.goto('/');
    await button('Enter dashboard').click();
    if(process.env.VX_NEXT)await expect(page.locator('vx-keys [data-slot=kbd-group]')).toBeAttached();
    await page.evaluate(()=>document.fonts.ready);
    await screenshot('Dashboard');
    await fits();
    await button('Focus').click();
    const watch=page.getByRole('timer');
    await expect(watch).toHaveAttribute('aria-label','25:00');
    await button('5 min').click();
    await expect(watch).toHaveAttribute('aria-label','05:00');
    await fits();
    await button('Start focus').click();
    await page.clock.setFixedTime(new Date('2026-12-11T04:48:00Z'));
    await expect(watch).toHaveAttribute('aria-label','04:15');
    if(process.env.VX_NEXT) await expect(page.locator('.focus-clock number-flow-react')).toHaveCount(2);
    await screenshot('Focus');
    await button('Pause').click();
    await page.keyboard.press('Escape');
    await fits();
    await page.reload();
    await expect(page.locator('.session-chip')).toContainText('04:15');
    await page.locator('.session-chip').click();
    await button('Resume').click();
    await page.clock.setFixedTime(new Date('2026-12-11T04:52:16Z'));
    await expect(watch).toHaveAttribute('aria-label','00:00');
    await button('View protocols').click();
    await expect(page.locator('.session-chip')).toBeHidden();
    await expect(page.locator('.quest[open] summary')).toContainText('Study & Work');
    await expect(page.locator('.task:focus')).toContainText('Complete college responsibilities');
    await expect(page.locator('.formula-readout')).toHaveAttribute('aria-label',/0%/);
    await page.locator('.quest[open] .check').first().click();
    await expect(page.locator('.formula-readout')).not.toHaveAttribute('aria-label',/ 0%/);
    await screenshot('Protocols');
    await fits();
    await page.keyboard.press('Control+k');
    const search=page.getByRole('searchbox');
    await expect(search).toBeFocused();
    await screenshot('Search');
    await search.fill('no-such-title');
    await expect(page.locator('.command-list')).toContainText('No matches');
    await search.fill('analytics');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading',{level:1})).toHaveText('Analytics');
    await button('Quick access').click();
    await page.getByRole('searchbox').fill('Refine trading');
    await page.keyboard.press('Enter');
    await expect(page.locator('.quest[open] summary')).toContainText('Study & Work');
    await expect(page.locator('.task:focus')).toContainText('Refine trading concepts');
    await expect(page.locator('.quest[open] .relic-CircleCheck')).toHaveCount(1);
    expect(issues).toEqual([]);
  });
}

test('Motion only runs when requested and leaves a stable dashboard', async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.getByRole('button',{name:'Enter dashboard'}).click();
  if(process.env.VX_NEXT)await expect(page.locator('.dial number-flow-react')).toBeAttached();
  await page.getByRole('button',{name:'Play Haki'}).click();
  await expect(page.locator('.haki-cut')).toHaveCount(1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.haki-cut,.haki-arc')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.getByRole('button',{name:'Focus',exact:true}).click();
  await page.getByRole('button',{name:'15 min'}).click();
  await expect(page.getByRole('timer')).toHaveAttribute('aria-label','15:00');
  await page.getByRole('button',{name:'Start focus'}).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.session-chip')).toBeVisible();
  const hero=page.locator('.discipline-hero');
  const rect=await hero.boundingBox();
  await expect(page.locator('.session-chip')).not.toContainText('15:00');
  expect(await hero.boundingBox()).toEqual(rect);
  await page.locator('.session-chip').click();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(page.getByRole('timer')).toHaveAttribute('aria-label','25:00');
  await page.keyboard.press('Escape');
  await expect(page.locator('.session-chip')).toBeHidden();
  expect(errors).toEqual([]);
});
