import {test,expect} from './edge-fixture.mjs';

test('Today advances the routine queue and respects the grace window',async({page})=>{
  const start=Date.parse('2027-01-04T08:58:00+05:30');
  await page.clock.install({time:start-1000});
  await page.clock.pauseAt(start);
  await page.goto('/os/index.html');
  const timer=page.locator('.lx-live time'),queue=page.locator('.lx-w4');
  await expect(timer).toHaveText('00:02:00');
  await expect(queue).not.toContainText('Analyze mistakes');
  await queue.getByRole('button',{name:'Wake up on time'}).click();
  await expect(queue).toContainText('Analyze mistakes');
  await page.clock.fastForward(120000);
  await expect(page.locator('.lx-live')).toContainText('grace ends in');
  await expect(timer).toHaveText('01:00:00');
  await page.clock.fastForward(3600000);
  await expect(queue).toContainText('Study & Work');
  await expect(timer).toHaveText('02:30:00');
  await page.locator('.lx-live').click();
  await expect(page.locator('body')).toHaveAttribute('data-page','Protocols');
});

test('installed app shortcuts resolve to reports',async({page})=>{
  for(const manifest of ['/manifest.webmanifest','/os/manifest.webmanifest']){
    const response=await page.request.get(manifest);
    const data=await response.json();
    expect(data.name).toContain('VALDRÆX');
    await page.goto(data.shortcuts[0].url);
    await expect(page.locator('.rp-grid')).toBeVisible();
  }
});
