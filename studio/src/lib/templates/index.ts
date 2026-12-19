import type { Lang, Niche, Project } from '../types';
import { corporateTemplate } from './corporate';
import { landingTemplate } from './landing';
import { newsTemplate } from './news';
import { shopTemplate } from './shop';

export interface TemplateMeta {
  id: Niche;
  name: string;
  label: Record<Lang, string>;
  description: Record<Lang, string>;
  swatch: string[];
  create: () => Project;
}

export const TEMPLATES: TemplateMeta[] = [
  { id: 'news', name: 'Kundalik', label: { ru: 'Новостной портал', uz: 'Yangiliklar portali' }, description: { ru: 'Газетная типографика, лента с рубриками', uz: 'Gazeta tipografikasi, ruknli lenta' }, swatch: ['#FFFFFF', '#111111', '#D7261E'], create: newsTemplate },
  { id: 'shop', name: 'Rishton Sopol', label: { ru: 'Интернет-магазин', uz: 'Internet-do‘kon' }, description: { ru: 'Керамика, цены в сумах, каталог', uz: 'Kulolchilik, so‘mdagi narxlar, katalog' }, swatch: ['#FBF6EE', '#1E3A6B', '#C2552B'], create: shopTemplate },
  { id: 'landing', name: 'Tezkor Logistika', label: { ru: 'Бизнес-лендинг', uz: 'Biznes-lending' }, description: { ru: 'Тёмный экран, крупный гротеск, тарифы', uz: 'Qorong‘i ekran, yirik shrift, tariflar' }, swatch: ['#1A1C1A', '#F3F4EF', '#C6F432'], create: landingTemplate },
  { id: 'corporate', name: 'Samarqand Audit', label: { ru: 'Корпоративный сайт', uz: 'Korporativ sayt' }, description: { ru: 'Услуги, отзывы, две страницы', uz: 'Xizmatlar, fikrlar, ikki sahifa' }, swatch: ['#F7F5F0', '#14213D', '#A8834B'], create: corporateTemplate },
];

export function createFromTemplate(id: string): Project {
  const t = TEMPLATES.find((x) => x.id === id) ?? TEMPLATES[0];
  return t.create();
}
