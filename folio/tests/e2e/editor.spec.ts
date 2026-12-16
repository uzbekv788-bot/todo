import { expect, test } from '@playwright/test';
import { newEmpty, newSample, sheet } from './helpers';

test('пошаговая форма → живой предпросмотр A4', async ({ page }) => {
  await newEmpty(page);
  await page.getByTestId('in-data.basics.fullName').fill('Иван Петров');
  await page.getByTestId('in-data.basics.city').fill('Казань');
  await page.getByTestId('in-data.basics.email').fill('ivan@example.com');
  await expect(sheet(page).locator('[data-path="data.basics.fullName"]')).toHaveText('Иван Петров');
  await expect(sheet(page)).toContainText('Казань');

  await page.getByTestId('step-next').click();
  await page.getByTestId('in-title').fill('Аналитик данных');
  await page.getByTestId('in-data.basics.summary').fill('Строю отчёты в Power BI и SQL.');
  await expect(sheet(page)).toContainText('Аналитик данных');
  await expect(sheet(page)).toContainText('Строю отчёты');

  await page.getByTestId('step-experience').click();
  await page.getByTestId('add-experience').click();
  await page.getByTestId('in-data.experience.0.position').fill('Аналитик');
  await page.getByTestId('in-data.experience.0.company').fill('Ромашка');
  await expect(sheet(page).locator('.blk-experience')).toContainText('Ромашка');

  await page.getByTestId('step-skills').click();
  await page.getByTestId('skill-draft').fill('SQL, Python, Power BI');
  await page.getByTestId('skill-add').click();
  await expect(sheet(page).locator('.blk-skills')).toContainText('Python');

  // автосохранение
  await expect(page.getByTestId('save-state')).toContainText('Сохранено');
  await page.reload();
  await expect(sheet(page)).toContainText('Иван Петров');
  await expect(sheet(page)).toContainText('Python');
});

test('правка прямо на листе, undo/redo', async ({ page }) => {
  await newSample(page);
  const name = sheet(page).locator('[data-path="data.basics.fullName"]');
  await name.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Мария Иванова');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('in-data.basics.fullName')).toHaveValue('Мария Иванова');

  await page.getByTestId('undo').click();
  await expect(page.getByTestId('in-data.basics.fullName')).toHaveValue('Анна Соколова');
  await expect(name).toHaveText('Анна Соколова');
  await page.getByTestId('redo').click();
  await expect(name).toHaveText('Мария Иванова');

  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('Control+z');
  await expect(name).toHaveText('Анна Соколова');
});

test('5 шаблонов, дизайн-настройки', async ({ page }) => {
  await newSample(page);
  for (const t of ['classic', 'minimal', 'corporate', 'creative', 'tech']) {
    await page.getByTestId(`tpl-${t}`).click();
    await expect(sheet(page).locator(`.rs-page.rs-${t}`).first()).toBeVisible();
  }
  // в двухколоночных шаблонах навыки уходят в боковую колонку
  await expect(sheet(page).locator('.col.side .blk-skills')).toBeVisible();
  await page.getByTestId('font-body').selectOption('Lora');
  await expect(sheet(page).locator('.rs-page').first()).toHaveAttribute('style', /Lora/);
  await page.getByTestId('range-fontSize').fill('11');
  await expect(sheet(page).locator('.rs-page').first()).toHaveAttribute('style', /--fs: 11pt/);
});

test('разделы: скрытие, удаление, добавление, перетаскивание', async ({ page }) => {
  await newSample(page);
  await page.getByTestId('step-sections').click();
  const rows = page.getByTestId('section-row');
  await expect(rows.first()).toHaveAttribute('data-type', 'summary');

  // скрыть «Профиль»
  await rows.first().getByTestId('section-toggle').click();
  await expect(sheet(page).locator('.blk-summary')).toHaveCount(0);
  await rows.first().getByTestId('section-toggle').click();
  await expect(sheet(page).locator('.blk-summary')).toHaveCount(1);

  // перетаскивание клавиатурой (dnd-kit): «Профиль» вниз на одну позицию
  const handle = rows.first().getByTestId('drag-handle');
  await handle.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await expect(rows.nth(0)).toHaveAttribute('data-type', 'experience');
  await expect(rows.nth(1)).toHaveAttribute('data-type', 'summary');
  const order = await sheet(page).locator('.rs-page').first().locator('.blk-first').evaluateAll((els) => els.map((e) => e.className));
  expect(order[0]).toContain('blk-experience');

  // перетаскивание мышью
  const box1 = await rows.nth(2).getByTestId('drag-handle').boundingBox();
  const box0 = await rows.nth(0).getByTestId('drag-handle').boundingBox();
  await page.mouse.move(box1!.x + 5, box1!.y + 5);
  await page.mouse.down();
  await page.mouse.move(box0!.x + 5, box0!.y - 10, { steps: 12 });
  await page.mouse.up();
  await expect(rows.nth(0)).toHaveAttribute('data-type', 'education');

  // удалить и вернуть из каталога
  await page.locator('[data-type="languages"]').getByTestId('section-remove').click();
  await expect(sheet(page).locator('.blk-languages')).toHaveCount(0);
  await page.getByTestId('add-section-languages').click();
  await expect(sheet(page).locator('.blk-languages')).toHaveCount(1);

  // свой раздел
  await page.getByTestId('add-section-custom').click();
  await expect(sheet(page).locator('.blk-custom')).toContainText('Заголовок');
});

test('многостраничность и «Уместить»', async ({ page }) => {
  await newSample(page);
  await expect(page.getByTestId('page-count')).toHaveText(/2 стр/);
  await expect(sheet(page).locator('.rs-page')).toHaveCount(2);
  // каждая страница — ровно A4 и без переполнения
  const sizes = await sheet(page).locator('.rs-page').evaluateAll((els) =>
    els.map((e) => {
      const f = e.querySelector('[data-flow="main"]') as HTMLElement;
      return { h: (e as HTMLElement).offsetHeight, over: f.scrollHeight - f.clientHeight };
    }),
  );
  for (const s of sizes) {
    expect(Math.abs(s.h - 1123)).toBeLessThan(3);
    expect(s.over).toBeLessThanOrEqual(1);
  }
  await page.getByTestId('fit-button').click();
  await expect(page.getByTestId('page-count')).toHaveText(/1 стр/, { timeout: 20_000 });
});
