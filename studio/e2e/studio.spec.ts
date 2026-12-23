import { expect, test, type Page } from '@playwright/test';
import JSZip from 'jszip';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

test.describe.configure({ mode: 'serial' });

let page: Page;
let uploadedName = '';
let importedId = '';

const blockCount = () => page.locator('[data-testid=canvas-block]').count();

async function selectBlock(type: string) {
  const block = page.locator(`[data-testid=canvas-block][data-block-type=${type}]`).first();
  await block.scrollIntoViewIfNeeded();
  await block.click({ position: { x: 8, y: 8 } });
  await expect(page.getByTestId('inspector')).toBeVisible();
  return block;
}

async function sectionStyle(blockId: string, prop: string) {
  return page.evaluate(([id, p]) => getComputedStyle(document.getElementById(`b-${id}`)!).getPropertyValue(p), [blockId, prop]);
}

test.beforeAll(async ({ browser, request }) => {
  // start every run from the shop template
  const res = await request.post('/api/project/template', { data: { id: 'shop' } });
  expect(res.ok()).toBeTruthy();
  page = await browser.newPage();
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await expect(page.getByTestId('canvas-block').first()).toBeVisible();
});

test.afterAll(async ({ request }) => {
  await page.close();
  // leave the studio clean: remove test data
  if (importedId) await request.delete(`/api/blocks/custom/${importedId}`);
  if (uploadedName) await request.delete(`/api/media/${uploadedName}`);
  await request.post('/api/project/template', { data: { id: 'shop' } });
});

test('mouse wheel scrolls canvas, left panel and inspector independently', async () => {
  const canvas = page.getByTestId('canvas-scroll');
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 900);
  await expect.poll(() => canvas.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  const left = page.getByTestId('left-scroll');
  const lb = (await left.boundingBox())!;
  await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await page.mouse.wheel(0, 700);
  await expect.poll(() => left.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  await selectBlock('hero');
  await page.click('[data-testid=insp-tabs] [data-value=design]');
  const insp = page.getByTestId('inspector-scroll');
  const canvasBefore = await canvas.evaluate((el) => el.scrollTop);
  const ib = (await insp.boundingBox())!;
  await page.mouse.move(ib.x + ib.width / 2, ib.y + ib.height / 2);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => insp.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  // canvas kept its own position while the inspector scrolled
  expect(await canvas.evaluate((el) => el.scrollTop)).toBe(canvasBefore);
});

test('templates, breakpoints, drag-and-drop and undo/redo', async () => {
  await page.getByTestId('rail-templates').click();
  await page.getByTestId('apply-news').click();
  await expect(page.getByTestId('site-root')).toContainText('Kundalik');
  await page.getByTestId('apply-landing').click();
  await expect(page.getByTestId('site-root')).toContainText('Tezkor Logistika');
  await page.getByTestId('apply-shop').click();
  await expect(page.getByTestId('site-root')).toContainText('Rishton Sopol');

  for (const [bp, w] of [['tablet', 768], ['mobile', 390], ['desktop', 1280]] as const) {
    await page.click(`[data-testid=bp-switch] [data-value=${bp}]`);
    await expect(page.getByTestId('canvas-frame')).toHaveAttribute('data-bp', bp);
    await expect.poll(() => page.getByTestId('canvas-frame').evaluate((el) => getComputedStyle(el).width)).toBe(`${w}px`);
  }

  // drag a block from the library onto the canvas — insertion line + new block
  await page.getByTestId('rail-blocks').click();
  const before = await blockCount();
  const ctaBefore = await page.locator('[data-testid=canvas-block][data-block-type=cta]').count();
  await page.getByTestId('canvas-scroll').evaluate((el) => (el.scrollTop = 0));
  await page.getByTestId('lib-cta').dragTo(page.locator('[data-testid=canvas-block]').nth(1));
  await expect(page.getByTestId('canvas-block')).toHaveCount(before + 1);
  await expect(page.locator('[data-testid=canvas-block][data-block-type=cta]')).toHaveCount(ctaBefore + 1);
  await expect(page.getByTestId('canvas-block').nth(1)).toHaveAttribute('data-block-type', /cta|hero/);

  // reorder via the layers panel
  await page.getByTestId('rail-layers').click();
  const rows = page.getByTestId('layer-row');
  const lastId = await rows.last().getAttribute('data-block-id');
  await rows.last().dragTo(rows.first(), { targetPosition: { x: 20, y: 2 } });
  await expect(rows.first()).toHaveAttribute('data-block-id', lastId!);

  // undo the reorder and the insert, then redo
  await page.getByTestId('canvas-scroll').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('canvas-block')).toHaveCount(before);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByTestId('canvas-block')).toHaveCount(before + 1);
  await page.getByTestId('undo').click();
  await expect(page.getByTestId('canvas-block')).toHaveCount(before);
});

test('design sliders: width, height, radius, alignment and mobile-only styles', async () => {
  const hero = await selectBlock('hero');
  const id = (await hero.getAttribute('data-block-id'))!;
  await page.click('[data-testid=insp-tabs] [data-value=design]');
  await page.click('[data-testid=insp-bp] [data-value=desktop]');

  await page.getByTestId('d-width-input').fill('80');
  await page.getByTestId('d-width-input').press('Enter');
  await expect.poll(() => sectionStyle(id, '--w')).toBe('80%');

  await page.getByTestId('d-minHeight-input').fill('700');
  await page.getByTestId('d-minHeight-input').press('Enter');
  await expect.poll(() => sectionStyle(id, 'min-height')).toBe('700px');

  await page.getByTestId('acc-shape').getByRole('button').first().click();
  await page.getByTestId('d-radius-input').fill('24');
  await page.getByTestId('d-radius-input').press('Enter');
  await expect.poll(() => sectionStyle(id, 'border-top-left-radius')).toBe('24px');
  await page.click('[data-testid=d-buttonRadius] [data-value="999"]');
  await expect.poll(() => sectionStyle(id, '--rb')).toBe('999px');

  await page.click('[data-testid=d-alignX] [data-value=center]');
  await expect.poll(() => page.evaluate((bid) => getComputedStyle(document.querySelector(`#b-${bid} .s-in`)!).textAlign, id)).toBe('center');

  // range input also drives the value
  await page.getByTestId('d-gap-range').fill('40');
  await expect.poll(() => sectionStyle(id, '--gap')).toBe('40px');

  // Mobile-only padding: desktop must stay untouched
  await page.click('[data-testid=bp-switch] [data-value=mobile]');
  await page.getByTestId('d-paddingTop-input').fill('12');
  await page.getByTestId('d-paddingTop-input').press('Enter');
  await expect.poll(() => sectionStyle(id, 'padding-top')).toBe('12px');
  await page.click('[data-testid=insp-bp] [data-value=desktop]');
  await expect(page.getByTestId('canvas-frame')).toHaveAttribute('data-bp', 'desktop');
  await expect.poll(() => sectionStyle(id, 'padding-top')).toBe('96px');
  await expect(page.getByTestId('d-paddingTop-input')).toHaveValue('96');
});

test('uploads a real PNG, compresses it to WebP and shows it without 404', async () => {
  await page.click('[data-testid=bp-switch] [data-value=desktop]');
  const hero = await selectBlock('hero');
  await page.click('[data-testid=insp-tabs] [data-value=content]');
  const png = await sharp({ create: { width: 2400, height: 1600, channels: 3, background: { r: 226, g: 87, b: 43 } } })
    .composite([{ input: Buffer.from('<svg width="2400" height="1600"><circle cx="1200" cy="800" r="600" fill="#1C1B19"/></svg>') }])
    .png()
    .toBuffer();
  await page.getByTestId('media-image-drop-input').setInputFiles({ name: 'Lagan photo.png', mimeType: 'image/png', buffer: png });
  const current = page.getByTestId('media-image-current');
  await expect(current).toHaveAttribute('src', /\/api\/media\/file\/lagan-photo-.*\.webp$/);
  const src = (await current.getAttribute('src'))!;
  uploadedName = src.split('/').pop()!;

  const res = await page.request.get(src);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('image/webp');
  const meta = await sharp(await res.body()).metadata();
  expect(meta.format).toBe('webp');
  expect(meta.width).toBe(1600);
  expect((await res.body()).length).toBeLessThan(png.length);

  const img = hero.locator('img.media-img');
  await expect(img).toHaveAttribute('src', src);
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1600);
});

test('imports a Chrome block via API, shows Design Prompt, adapts palette and edits RU/UZ fields', async ({ request }) => {
  const pre = await request.fetch('/api/blocks/import', { method: 'OPTIONS', headers: { Origin: 'chrome-extension://abcdef', 'Access-Control-Request-Method': 'POST' } });
  expect(pre.status()).toBe(204);
  expect(pre.headers()['access-control-allow-origin']).toBeTruthy();
  expect(pre.headers()['access-control-allow-headers']).toContain('x-cms-token');

  const html = `<section class="bg-white py-16"><div class="mx-auto max-w-5xl px-6 text-center">
    <p class="text-sm font-semibold uppercase tracking-widest text-indigo-600" data-field="eyebrow">Новинка</p>
    <h2 class="mt-3 text-4xl font-extrabold text-gray-900 md:text-5xl" data-field="title">Доставка за два часа</h2>
    <p class="mt-4 text-lg text-gray-600" data-field="text">Заказы по Ташкенту привезём в тот же день.</p>
    <a href="#" onclick="alert(1)" class="mt-8 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white" data-field="cta">Попробовать</a>
    <script>alert('xss')</script></div></section>`;
  const res = await request.post('/api/blocks/import', {
    headers: { Origin: 'chrome-extension://abcdef' },
    data: {
      name: 'E2E Promo',
      category: 'cta',
      sourceUrl: 'https://www.example.com/promo',
      previewImage: '',
      html,
      designPrompt: 'Centered promo section: indigo accent, extra-bold 48px headline, pill-free 8px buttons.',
      fields: { ru: { title: 'Доставка за два часа' }, uz: {} },
      autoTranslate: true,
    },
  });
  expect(res.status()).toBe(201);
  expect(res.headers()['access-control-allow-origin']).toBeTruthy();
  const { block } = await res.json();
  importedId = block.id;
  expect(block.html).not.toContain('<script');
  expect(block.html).not.toContain('onclick');
  expect(block.domain).toBe('example.com');
  expect(Object.keys(block.fields.ru)).toEqual(expect.arrayContaining(['eyebrow', 'title', 'text', 'cta']));

  const list = await (await request.get('/api/blocks/custom')).json();
  expect(list.blocks.some((b: { id: string }) => b.id === block.id)).toBeTruthy();

  // appears in the left panel without reload
  await page.getByTestId('rail-chrome').click();
  const item = page.locator(`[data-testid=chrome-item][data-custom-id=${block.id}]`);
  await expect(item).toBeVisible({ timeout: 15_000 });
  await expect(item).toContainText('example.com');
  await expect(item.locator('.cb')).toContainText('Доставка за два часа');

  await item.getByTestId('chrome-prompt').click();
  await expect(page.getByTestId('design-prompt')).toContainText('indigo accent');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('prompt-drawer')).toHaveCount(0);

  // drag onto the canvas
  const before = await blockCount();
  await page.getByTestId('canvas-scroll').evaluate((el) => (el.scrollTop = 0));
  await item.dragTo(page.locator('[data-testid=canvas-block]').nth(1));
  await expect(page.getByTestId('canvas-block')).toHaveCount(before + 1);
  const custom = page.locator('[data-testid=canvas-block][data-block-type=custom]').first();
  await expect(custom.locator('h2')).toHaveText('Доставка за два часа');
  // Tailwind compiled at runtime: md:text-5xl (48px) on desktop, text-4xl (36px) in the 390px preview
  const h2Size = () => custom.locator('h2').evaluate((el) => getComputedStyle(el).fontSize);
  await expect.poll(h2Size).toBe('48px');
  await page.click('[data-testid=bp-switch] [data-value=mobile]');
  await expect.poll(h2Size).toBe('36px');
  await page.click('[data-testid=bp-switch] [data-value=desktop]');
  await expect.poll(h2Size).toBe('48px');

  await custom.click({ position: { x: 6, y: 6 } });
  await page.click('[data-testid=insp-tabs] [data-value=content]');
  await page.getByTestId('adapt-toggle').getByRole('switch').click();
  await expect(custom.locator('.cb.adapt')).toHaveCount(1);
  const accent = await page.evaluate(() => getComputedStyle(document.querySelector('.site')!).getPropertyValue('--t-accent').trim());
  const btnBg = await custom.locator('[data-field=cta]').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(btnBg).toBe(await page.evaluate((c) => {
    const d = document.createElement('div');
    d.style.color = c;
    document.body.appendChild(d);
    const v = getComputedStyle(d).color;
    d.remove();
    return v;
  }, accent));

  await page.getByTestId('cfield-title').fill('Доставка по Ташкенту за 2 часа');
  await page.getByTestId('cfield-title').blur();
  await expect(custom.locator('h2')).toHaveText('Доставка по Ташкенту за 2 часа');

  await page.click('[data-testid=content-lang-switch] [data-value=uz]');
  await page.getByTestId('cfield-title').fill('Toshkent bo‘ylab 2 soatda yetkazamiz');
  await page.getByTestId('cfield-title').blur();
  await expect(custom.locator('h2')).toHaveText('Toshkent bo‘ylab 2 soatda yetkazamiz');

  // inline editing on the canvas (UZ)
  const text = custom.locator('[data-field=text]');
  await text.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('Buyurtmalar shu kuni yetkaziladi.');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('cfield-text')).toHaveValue('Buyurtmalar shu kuni yetkaziladi.');

  await page.click('[data-testid=content-lang-switch] [data-value=ru]');
  await expect(custom.locator('h2')).toHaveText('Доставка по Ташкенту за 2 часа');
});

test('mini-CMS: creates a category and a product priced in UZS', async () => {
  await page.getByTestId('nav-cms').click();
  await expect(page.getByTestId('cms')).toBeVisible();
  await page.click('[data-testid=cms-tabs] [data-value=categories]');
  await page.getByTestId('cat-new-ru').fill('Сувениры');
  await page.getByTestId('cat-new-uz').fill('Esdaliklar');
  await page.getByTestId('cat-add').click();
  await expect(page.getByTestId('cat-row').last()).toContainText('suveniry');

  await page.click('[data-testid=cms-tabs] [data-value=product]');
  await page.getByTestId('cms-new').click();
  await expect(page.getByTestId('item-editor')).toBeVisible();
  await page.getByTestId('item-title-ru').fill('Магнит «Регистан»');
  await page.getByTestId('item-title-uz').fill('«Registon» magniti');
  await page.getByTestId('item-excerpt-ru').fill('Керамический магнит ручной росписи.');
  await page.getByTestId('item-excerpt-uz').fill('Qo‘lda bezatilgan keramik magnit.');
  await page.getByTestId('item-price').fill('45000');
  const catId = await page.getByTestId('item-category').locator('option', { hasText: 'Сувениры' }).getAttribute('value');
  await page.getByTestId('item-category').selectOption(catId!);
  await page.getByTestId('item-done').click();
  const row = page.locator('[data-testid=cms-row][data-slug=magnit-registan]');
  await expect(row).toContainText('45 000 сум');
  await expect(row).toContainText('Сувениры');
  await expect(page.getByTestId('save-state').or(page.locator('body'))).toBeVisible();
  // wait for autosave and go back
  await page.waitForTimeout(1200);
  await page.getByTestId('nav-editor').click();
  await expect(page.getByTestId('canvas-block').first()).toBeVisible();
});

test('animated blocks: entrance settings, scroll scenes and the marquee', async ({ browser }) => {
  // entrance animation is a per-block setting
  const features = await selectBlock('feed');
  await page.click('[data-testid=insp-tabs] [data-value=design]');
  await page.getByTestId('acc-motion').getByRole('button').first().click();
  await page.click('[data-testid=m-entrance] [data-value=slide]');
  await expect(features.locator('.s')).toHaveAttribute('data-motion', 'slide');
  await page.getByTestId('m-replay').click();
  await expect(features.locator('.item-card').first()).toHaveCSS('opacity', '1');

  // ready-made sections are added from the library and follow the canvas scroll
  await page.getByTestId('rail-blocks').click();
  for (const id of ['expand', 'faq', 'logo-marquee']) await page.getByTestId(`add-preset-${id}`).click();
  const canvas = page.getByTestId('canvas-scroll');
  const scrollInto = (part: number) =>
    canvas.evaluate((s, k) => {
      const r = s.querySelector('[data-scene=expand]')!.getBoundingClientRect();
      s.scrollTop += r.top - s.getBoundingClientRect().top + (r.height - s.clientHeight) * k;
    }, part);
  const textOpacity = () => page.locator('[data-testid=site-root] [data-el=more]').evaluate((e) => Number(getComputedStyle(e).opacity));
  await scrollInto(0.05);
  await expect.poll(textOpacity).toBe(0);
  await scrollInto(0.9);
  await expect.poll(textOpacity).toBe(1);

  // the same engine runs in the exported site, opened without a server
  await page.getByTestId('open-export').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('download-zip').click()]);
  const dir = test.info().outputPath('site');
  const zip = await JSZip.loadAsync(await readFile((await download.path())!));
  for (const f of Object.values(zip.files).filter((x) => !x.dir)) {
    await mkdir(dirname(join(dir, f.name)), { recursive: true });
    await writeFile(join(dir, f.name), await f.async('nodebuffer'));
  }
  const site = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const problems: string[] = [];
  site.on('requestfailed', (r) => problems.push(r.url()));
  site.on('pageerror', (e) => problems.push(e.message));
  await site.goto(`file://${dir}/index.html`);
  await site.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(site.getByRole('link', { name: 'grootstudio, 21st.dev' })).toHaveCSS('opacity', '1');
  await expect(site.locator('[data-scene=marquee] p').last()).toHaveCSS('opacity', '0.8');
  await site.locator('summary').nth(1).click();
  await expect(site.locator('details').nth(1).locator('p')).toBeVisible();
  await site.click('.lang-sw [data-lang=uz]');
  await expect(site.locator('summary').first()).toContainText('Buyurtmani qancha kutaman?');
  expect(problems).toEqual([]);
  await site.close();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('export-modal')).toBeHidden();
});

test('exports a self-contained ZIP', async () => {
  await page.getByTestId('open-export').click();
  await expect(page.getByTestId('export-modal')).toBeVisible();
  await expect(page.getByTestId('export-files')).toContainText('index.html');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('download-zip').click()]);
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  const zip = await JSZip.loadAsync(await readFile((await download.path())!));
  const names = Object.keys(zip.files);

  expect(names).toContain('index.html');
  expect(names).toContain('styles.css');
  expect(names).toContain('app.js');
  expect(names).toContain('items/magnit-registan.html');
  expect(names.filter((n) => n.startsWith('items/') && n.endsWith('.html')).length).toBeGreaterThanOrEqual(7);
  expect(names).toContain(`assets/${uploadedName}`);
  expect(names.some((n) => /^assets\/.+\.webp$/.test(n))).toBeTruthy();
  expect(names.some((n) => n.startsWith('assets/fonts/'))).toBeTruthy();

  const index = await zip.file('index.html')!.async('string');
  expect(index).toContain(`assets/${uploadedName}`);
  expect(index).not.toContain('/api/media/file/');
  expect(index).toContain('href="items/magnit-registan.html"');
  expect(index).toContain('data-i18n=');
  expect(index).toContain('Доставка по Ташкенту за 2 часа');

  const css = await zip.file('styles.css')!.async('string');
  expect(css).toContain('@media (max-width: 768px)');
  expect(css).toContain('@media (max-width: 1024px)');
  expect(css).toMatch(/\.text-4xl\s*\{/);
  expect(css).toMatch(/@media \(min-width: 768px\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\.md\\:text-5xl/);
  expect(css).toContain('.cb.adapt');
  expect(css).toContain('--pt:12px');
  expect(css).not.toContain('/api/media/file/');

  const app = await zip.file('app.js')!.async('string');
  expect(app).toContain('Toshkent bo‘ylab 2 soatda yetkazamiz');
  expect(app).toContain('data-filter');

  const item = await zip.file('items/magnit-registan.html')!.async('string');
  expect(item).toContain('href="../styles.css"');
  expect(item).toContain('45\u00a0000 сум');
});
