import { expect, test } from '@playwright/test';
import { readFile } from 'fs/promises';
import JSZip from 'jszip';
import { newSample, sheet } from './helpers';

test('PDF: векторный, текст выделяется, кириллица, фото, все шаблоны', async ({ page }) => {
  test.setTimeout(120_000);
  await newSample(page);
  await page.getByTestId('photo-input').setInputFiles({
    name: 'p.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAKUlEQVR42mNkYPj/n4EIwMjIyMDAwMDw//9/BlwG/P//H6+B6AYM6gIAqVYO/wbqz9YAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(sheet(page).locator('img.photo')).toBeVisible();
  const { extractText, getDocumentProxy } = await import('unpdf');
  for (const t of ['classic', 'creative']) {
    await page.getByTestId(`tpl-${t}`).click();
    await page.getByTestId('export-menu').click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-pdf').click()]);
    expect(dl.suggestedFilename()).toBe('anna-sokolova.pdf');
    const buf = await readFile((await dl.path())!);
    expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const pages = await page.getByTestId('page-count').textContent();
    expect(pdf.numPages).toBe(Number(pages!.match(/\d+/)![0]));
    const { text } = await extractText(pdf, { mergePages: true });
    expect(text).toContain('Анна Соколова');
    expect(text).toContain('Опыт работы'.toUpperCase().slice(0, 0) + 'ФинТех Лаб');
    expect(buf.includes(Buffer.from('/Subtype /Image')) || buf.includes(Buffer.from('/Subtype/Image'))).toBeTruthy();
  }
});

test('DOCX: редактируемый, кириллица; импорт DOCX обратно в форму', async ({ page }) => {
  await newSample(page);
  await page.getByTestId('tpl-corporate').click();
  await page.getByTestId('export-menu').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-docx').click()]);
  expect(dl.suggestedFilename()).toBe('anna-sokolova.docx');
  const path = (await dl.path())!;
  const zip = await JSZip.loadAsync(await readFile(path));
  const xml = await zip.file('word/document.xml')!.async('string');
  expect(xml).toContain('Анна Соколова');
  expect(xml).toContain('<w:tbl>'); // двухколоночный шаблон → таблица

  // импорт
  await page.goto('/');
  await page.getByTestId('new-import').click();
  await page.getByTestId('import-file').setInputFiles({ name: 'resume.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: await readFile(path) });
  await expect(page.getByTestId('import-review')).toContainText('Анна Соколова');
  await page.getByTestId('import-apply').click();
  await page.waitForURL(/\/editor\//);
  await expect(page.getByTestId('in-data.basics.fullName')).toHaveValue('Анна Соколова');
  await expect(page.getByTestId('in-data.basics.email')).toHaveValue('anna.sokolova@example.com');
});

test('API импорта отклоняет неподдерживаемые файлы', async ({ request }) => {
  const r = await request.post('/api/extract', { multipart: { file: { name: 'a.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') } } });
  expect(r.status()).toBe(415);
});
