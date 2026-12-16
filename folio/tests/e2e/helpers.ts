import { expect, type Page } from '@playwright/test';

export const sheet = (page: Page) => page.locator('.stage .rs-pages');

export async function newSample(page: Page) {
  await page.goto('/');
  await page.getByTestId('new-sample').click();
  await page.waitForURL(/\/editor\//);
  await expect(sheet(page)).toHaveAttribute('data-ready', '1');
}

export async function newEmpty(page: Page) {
  await page.goto('/');
  await page.getByTestId('new-empty').click();
  await page.waitForURL(/\/editor\//);
  await expect(sheet(page)).toHaveAttribute('data-ready', '1');
}

export const VACANCY = `Senior Frontend Developer
Компания: Облако
Требования:
- Опыт с React и TypeScript от 4 лет
- Next.js и SSR
- GraphQL
- Docker и CI/CD
- Опыт наставничества
Будет плюсом:
- Kubernetes
- Английский B2`;
