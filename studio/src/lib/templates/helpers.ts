import type { Category, Item, Lang } from '../types';
import { uid } from '../utils';

export const L = (ru: string, uz: string): Record<Lang, string> => ({ ru, uz });

export function cat(slug: string, ru: string, uz: string): Category {
  return { id: `c-${slug}`, slug, name: { ru, uz } };
}

export function item(p: {
  slug: string;
  kind: 'article' | 'product';
  cat: string;
  image: string;
  price?: number;
  title: [string, string];
  excerpt: [string, string];
  body: [string, string];
  badge?: [string, string];
  date: string;
}): Item {
  return {
    id: uid('i'),
    slug: p.slug,
    kind: p.kind,
    categoryId: `c-${p.cat}`,
    image: p.image,
    price: p.price,
    title: L(...p.title),
    excerpt: L(...p.excerpt),
    body: L(...p.body),
    badge: p.badge ? L(...p.badge) : L('', ''),
    date: p.date,
    published: true,
  };
}
