import { expect, test } from '@playwright/test';
import { VACANCY, newEmpty, newSample, sheet } from './helpers';

test('AI: улучшение формулировки через «до/после» с подтверждением', async ({ page }) => {
  await newEmpty(page);
  await page.getByTestId('step-experience').click();
  await page.getByTestId('add-experience').click();
  await page.getByTestId('in-data.experience.0.position').fill('Верстальщик');
  await page.getByTestId('in-data.experience.0.description').fill('делал верстку сайтов');
  await page.getByTestId('item-card').getByTestId('ai-improve').click();
  const dlg = page.getByTestId('review-dialog');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('del')).not.toHaveCount(0);
  await expect(dlg.locator('ins')).not.toHaveCount(0);
  await expect(page.getByTestId('ai-provider')).toContainText('mock');
  // до подтверждения ничего не меняется
  await expect(sheet(page)).toContainText('делал верстку сайтов');
  await page.getByTestId('review-apply').click();
  await expect(sheet(page)).toContainText('Разрабатывал вёрстку веб-сайтов.');
  // автоснимок версии перед AI-правкой
  await page.getByTestId('tab-versions').click();
  await expect(page.getByTestId('version-row')).toHaveCount(1);
  await page.getByTestId('version-restore').click();
  await expect(sheet(page)).toContainText('делал верстку сайтов');
});

test('Вакансия: процент, совпадения, подсветка на листе, адаптация без выдумок, тренажёр', async ({ page, context }) => {
  await newSample(page);
  await page.getByTestId('tab-vacancy').click();
  await page.getByTestId('vacancy-text').fill(VACANCY);
  await page.getByTestId('analyze').click();
  const score = page.getByTestId('match-score');
  await expect(score).toBeVisible();
  const value = Number(await score.getAttribute('data-score'));
  expect(value).toBeGreaterThan(30);
  expect(value).toBeLessThan(100);
  await expect(page.getByTestId('matched-list')).toContainText('React');
  await expect(page.getByTestId('missing-list')).toContainText('GraphQL');
  await expect(page.getByTestId('ats-recs').locator('li')).not.toHaveCount(0);

  // подсветка на листе
  const marks = sheet(page).locator('mark.hl');
  await expect(marks.first()).toBeVisible();
  expect(await marks.count()).toBeGreaterThan(3);
  await expect(sheet(page).locator('mark.hl', { hasText: 'React' }).first()).toBeVisible();
  await page.getByTestId('highlight-toggle').uncheck();
  await expect(marks).toHaveCount(0);
  await page.getByTestId('highlight-toggle').check();

  // адаптация: правка с несуществующим навыком отклоняется сервером
  await page.getByTestId('tailor').click();
  const dlg = page.getByTestId('review-dialog');
  await expect(dlg).toBeVisible();
  await expect(page.getByTestId('review-warnings')).toContainText('Отклонена правка');
  await expect(dlg.getByTestId('change').filter({ hasText: 'Желаемая должность' })).toHaveCount(0);
  await page.getByTestId('review-apply').click();
  await expect(sheet(page).locator('[data-path="data.basics.summary"]')).toContainText('Релевантный стек');
  await expect(sheet(page)).not.toContainText('graphql');

  // тренажёр
  await expect(page.getByTestId('trainer-box')).toBeVisible();
  await page.getByTestId('to-trainer').click();
  const link = await page.getByTestId('trainer-link').inputValue();
  expect(link).toMatch(/\/trainer\/[A-Za-z0-9]{20}$/);
  const t = await context.newPage();
  await t.goto(link);
  await expect(t.getByTestId('trainer-title')).toContainText('Senior Frontend Developer');
  await expect(t.locator('.pill.red', { hasText: 'graphql' })).toBeVisible();
  await expect(t.getByText('Расскажите о своём опыте с graphql')).toBeVisible();
});

test('AI: перевод и сопроводительное письмо', async ({ page }) => {
  await newSample(page);
  await page.getByTestId('tab-ai').click();
  await page.getByTestId('translate-lang').selectOption('en');
  await page.getByTestId('ai-translate').click();
  await expect(page.getByTestId('change').first()).toBeVisible();
  await page.getByTestId('review-apply').click();
  await expect(sheet(page).locator('[data-path="data.basics.title"]')).toContainText('[EN]');
  await expect(sheet(page)).toContainText('present'); // локаль дат сменилась

  await page.getByRole('button', { name: 'Открыть' }).click();
  await page.getByRole('dialog').locator('textarea').first().fill('Вакансия: Frontend, React');
  await page.getByTestId('cover-generate').click();
  await expect(page.getByTestId('cover-text')).toHaveValue(/С уважением/);
});

test('API: статус провайдеров и валидация', async ({ request }) => {
  const s = await (await request.get('/api/ai/status')).json();
  expect(s.providers.map((p: { id: string }) => p.id)).toEqual(['gemini', 'groq']);
  expect(s.providers[1].model).toBe('openai/gpt-oss-120b');
  const bad = await request.post('/api/ai', { data: { task: 'nope', payload: {} } });
  expect(bad.status()).toBe(400);
});
