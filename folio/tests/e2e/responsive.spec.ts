import { expect, test } from '@playwright/test';
import { newSample } from './helpers';

const noHScroll = async (page: import('@playwright/test').Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

for (const vp of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'desktop', width: 1440, height: 900 },
]) {
  test(`адаптивность: ${vp.name}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/');
    await noHScroll(page);
    await newSample(page);
    await noHScroll(page);
    if (vp.width < 860) {
      await expect(page.locator('.mobile-tabs')).toBeVisible();
      await expect(page.locator('.pane.left')).toBeVisible();
      await expect(page.getByTestId('stage')).toBeHidden();
      await page.getByTestId('m-sheet').click();
      await expect(page.getByTestId('stage')).toBeVisible();
      await expect(page.locator('.stage .rs-pages .rs-page').first()).toBeVisible();
      await page.getByTestId('m-tools').click();
      await expect(page.getByTestId('design-panel')).toBeVisible();
    } else {
      await expect(page.locator('.mobile-tabs')).toBeHidden();
      await expect(page.getByTestId('stage')).toBeVisible();
    }
    await page.screenshot({ path: `test-results/responsive-${vp.name}.png` });
  });
}
