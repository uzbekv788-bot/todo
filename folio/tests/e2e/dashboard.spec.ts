import { expect, test } from '@playwright/test';
import { newSample } from './helpers';

test('дашборд: создание, переименование, дублирование, вариант, удаление, сохранение', async ({ page }) => {
  await newSample(page);
  await page.goto('/');
  const cards = page.getByTestId('project-card');
  await expect(cards).toHaveCount(1);

  // переименование
  await page.getByTestId('project-menu').click();
  await page.getByRole('button', { name: 'Переименовать' }).click();
  await page.getByTestId('rename-input').fill('Резюме для Облака');
  await page.getByTestId('rename-input').press('Enter');
  await expect(page.getByTestId('project-name').first()).toHaveText(/Резюме для Облака/);

  // дублирование
  await page.getByTestId('project-menu').first().click();
  await page.getByRole('button', { name: 'Дублировать' }).click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByText('Резюме для Облака (копия)')).toBeVisible();

  // вариант под вакансию
  await page.getByTestId('project-menu').first().click();
  await page.getByRole('button', { name: 'Вариант под вакансию' }).click();
  await page.getByTestId('variant-label').fill('Облако, Senior');
  await page.getByTestId('variant-create').click();
  await page.waitForURL(/tab=vacancy/);
  await expect(page.getByTestId('vacancy-panel')).toBeVisible();
  await page.goto('/');
  await expect(cards).toHaveCount(3);
  await expect(page.locator('.proj.variant')).toHaveCount(1);

  // сохранение после перезагрузки
  await page.reload();
  await expect(cards).toHaveCount(3);

  // удаление
  await page.getByTestId('project-menu').last().click();
  await page.getByRole('button', { name: 'Удалить' }).click();
  await page.getByTestId('confirm-delete').click();
  await expect(cards).toHaveCount(2);
});
