import { expect, test } from '@playwright/test';
import { readFile } from 'fs/promises';
import JSZip from 'jszip';
import { newSample } from './helpers';

test('портфолио: генерация, устройства, шаблоны, публикация, ZIP', async ({ page, context }) => {
  test.setTimeout(120_000);
  await newSample(page);
  await page.getByTestId('open-site').click();
  await page.waitForURL(/\/site\//);
  const frame = page.frameLocator('[data-testid=site-frame]');
  await expect(frame.locator('h1')).toHaveText('Анна Соколова');
  for (const id of ['about', 'experience', 'projects', 'skills', 'education', 'contacts']) await expect(frame.locator(`#${id}`)).toHaveCount(1);

  await page.getByRole('button', { name: 'Смартфон' }).click();
  await expect(page.getByTestId('device-mobile')).toBeVisible();
  const w = await page.locator('[data-testid=site-frame]').evaluate((f) => (f as HTMLIFrameElement).contentWindow!.innerWidth);
  expect(w).toBe(390);
  await expect(frame.locator('.burger')).toBeVisible();
  await page.getByRole('button', { name: 'Планшет' }).click();
  await expect(page.getByTestId('device-tablet')).toBeVisible();

  await page.getByTestId('site-tpl-mono').click();
  await expect(frame.locator('html')).toHaveAttribute('data-tpl', 'mono');
  // скрыть секцию
  await page.getByTestId('site-section').filter({ hasText: 'Образование' }).locator('input').uncheck();
  await expect(frame.locator('#education')).toHaveCount(0);

  await page.getByTestId('publish').click();
  const url = await page.getByTestId('publish-url').inputValue();
  expect(url).toMatch(/\/p\/anna-sokolova-[a-z0-9]{8}$/);
  const pub = await context.newPage();
  await pub.goto(url);
  await expect(pub.locator('h1')).toHaveText('Анна Соколова');
  await expect(pub.locator('#education')).toHaveCount(0);
  const pdfHref = await pub.locator('a', { hasText: 'Скачать резюме' }).first().getAttribute('href');
  const pdf = await pub.request.get(pdfHref!);
  expect(pdf.headers()['content-type']).toBe('application/pdf');

  // обновление той же ссылки
  await page.getByTestId('site-tpl-grid').click();
  await page.getByTestId('publish').click();
  await expect(page.getByTestId('publish-url')).toHaveValue(url);
  await pub.reload();
  await expect(pub.locator('html')).toHaveAttribute('data-tpl', 'grid');

  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-zip').click()]);
  const zip = await JSZip.loadAsync(await readFile((await dl.path())!));
  expect(Object.keys(zip.files).sort()).toEqual(expect.arrayContaining(['index.html', 'styles.css', 'script.js', 'resume.pdf']));
  expect(await zip.file('index.html')!.async('string')).toContain('href="styles.css"');
});
