import 'server-only';
import type { Browser } from 'playwright-core';
import type { ResumeDoc } from './types';

let browserPromise: Promise<Browser> | null = null;

async function launch(): Promise<Browser> {
  const { chromium } = await import('playwright-core');
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const sparticuz = (await import('@sparticuz/chromium')).default;
    return chromium.launch({ args: sparticuz.args, executablePath: await sparticuz.executablePath(), headless: true });
  }
  return chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true });
}

async function getBrowser(): Promise<Browser> {
  if (browserPromise) {
    const b = await browserPromise.catch(() => null);
    if (b?.isConnected()) return b;
  }
  browserPromise = launch();
  return browserPromise;
}

/** Векторный PDF: тот же HTML/CSS, что в предпросмотре, печатается Chromium. */
export async function renderPdf(doc: ResumeDoc, origin: string): Promise<Buffer> {
  const browser = await getBrowser();
  const ctx = await browser.newContext({ viewport: { width: 900, height: 1200 } });
  const headers: Record<string, string> = {};
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (Object.keys(headers).length) await ctx.setExtraHTTPHeaders(headers);
  try {
    const page = await ctx.newPage();
    await page.addInitScript((d) => {
      (window as unknown as { __FOLIO_DOC__: unknown }).__FOLIO_DOC__ = d;
    }, doc as unknown as Record<string, unknown>);
    await page.emulateMedia({ media: 'print' });
    await page.goto(`${origin}/print`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForSelector('.rs-pages[data-ready="1"]', { timeout: 20000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r)))));
    });
    await page.waitForTimeout(150);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
    return Buffer.from(pdf);
  } finally {
    await ctx.close();
  }
}

export function originOf(req: Request): string {
  if (process.env.PDF_RENDER_ORIGIN) return process.env.PDF_RENDER_ORIGIN.replace(/\/$/, '');
  const u = new URL(req.url);
  const host = req.headers.get('x-forwarded-host') ?? u.host;
  const proto = req.headers.get('x-forwarded-proto') ?? u.protocol.replace(':', '');
  return `${proto}://${host}`;
}
