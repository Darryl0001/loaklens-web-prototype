import { expect, test, type Page } from '@playwright/test';

function observeTransitions(page: Page) {
  return page.evaluateHandle(() => {
    const motions: string[] = [];
    document.addEventListener('transitionrun', (event) => {
      const element = event.target;
      if (!(element instanceof HTMLElement) || event.propertyName !== 'transform') return;

      if (element.dataset.pageMotion) {
        motions.push(`page-${element.dataset.pageMotion}`);
      } else if (element.matches('.preview-sheet, .history-drawer, .about-dialog')) {
        const leaving = element.closest('.modal-overlay')?.hasAttribute('data-closing');
        motions.push(`${element.className}-${leaving ? 'exit' : 'enter'}`);
      }
    });
    return motions;
  });
}

test('the product sheet follows a drag, settles after a short pull, and slides out after a swipe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const events = await observeTransitions(page);
  await page.getByRole('button', { name: 'Rice cooker under ₱1,500' }).click();
  const product = page.getByRole('button', { name: /Everyday Rice Cooker/ });
  await product.click();
  const sheet = page.getByRole('dialog', { name: 'Product preview' });
  const handle = sheet.getByRole('button', { name: 'Close product preview', exact: true });
  await expect.poll(() => events.evaluate((motions) => motions)).toContain('preview-sheet-enter');
  await handle.evaluate((element) => Promise.all(element.parentElement!.getAnimations().map((motion) => motion.finished)));
  const rect = (await handle.boundingBox())!;
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 24);
  await expect.poll(async () => (await handle.boundingBox())!.y - rect.y).toBeCloseTo(24, 0);
  await page.mouse.up();
  await expect.poll(async () => (await handle.boundingBox())!.y - rect.y).toBeCloseTo(0, 0);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 140, { steps: 8 });
  await page.mouse.up();
  await expect(sheet).toHaveCount(0);
  await expect.poll(() => events.evaluate((motions) => motions)).toContain('preview-sheet-exit');
  await expect(page.locator('.preview-sheet')).toHaveCount(0);
  await expect(product).toBeFocused();
});

test('drawer and page transitions run in both directions and honor reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const events = await observeTransitions(page);
  const history = page.getByRole('button', { name: 'Chat history', exact: true });
  await history.click();
  await expect.poll(() => events.evaluate((motions) => motions)).toContain('history-drawer-enter');
  await page.keyboard.press('Escape');
  await expect.poll(() => events.evaluate((motions) => motions)).toContain('history-drawer-exit');
  await expect(page.locator('.history-drawer')).toHaveCount(0);
  await expect(history).toBeFocused();

  await page.getByRole('button', { name: 'Browse', exact: true }).click();
  const product = page.getByRole('button', { name: /Everyday Rice Cooker/ });
  await product.click();
  await expect.poll(() => events.evaluate((motions) => motions)).toContain('page-enter');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect.poll(() => events.evaluate((motions) => motions)).toContain('page-exit');
  await expect(product).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Chat', exact: true }).click();
  await history.click();
  await expect(page.locator('.history-drawer')).toHaveCSS('transition-property', 'none');
  await page.getByRole('button', { name: 'Close chat history' }).click();
  await expect(page.locator('.history-drawer')).toHaveCount(0);
  expect((await events.evaluate((motions) => motions)).filter((motion) => motion.startsWith('history-drawer'))).toEqual([
    'history-drawer-enter', 'history-drawer-exit',
  ]);
});
