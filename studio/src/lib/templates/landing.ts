import { createBlock } from '../blocks';
import type { Project } from '../types';
import { uid } from '../utils';
import { L, cat, item } from './helpers';

export function landingTemplate(): Project {
  return {
    id: uid('p'),
    name: 'Tezkor Logistika',
    niche: 'landing',
    templateId: 'landing',
    theme: { ink: '#1A1C1A', paper: '#F3F4EF', surface: '#E7E9E1', dark: '#1A1C1A', darkInk: '#EDEDE6', accent: '#C6F432', accentInk: '#1A1C1A', headingFont: 'display', bodyFont: 'sans' },
    categories: [cat('keysy', 'Кейсы', 'Keyslar')],
    items: [
      item({ slug: 'keys-tekstilnaya-fabrika', kind: 'article', cat: 'keysy', image: '/builtin/warehouse.svg', date: '2026-11-20',
        title: ['Как мы сократили сроки доставки ткани в Стамбул до 6 дней', 'Istanbulga mato yetkazish muddatini 6 kungacha qanday qisqartirdik'],
        excerpt: ['Консолидация грузов и таможенное оформление в Андижане.', 'Yuklarni birlashtirish va Andijonda bojxona rasmiylashtiruvi.'],
        body: ['Клиент отправлял 4 фуры в месяц с простоем на границе до 3 суток. Мы перенесли оформление на терминал в Андижане и согласовали «зелёный коридор».', 'Mijoz oyiga 4 ta fura jo‘natib, chegarada 3 sutkagacha kutib qolardi. Biz rasmiylashtiruvni Andijondagi terminalga ko‘chirdik va «yashil yo‘lak»ni kelishdik.'] }),
    ],
    pages: [
      {
        id: uid('pg'),
        slug: 'index',
        title: L('Главная', 'Bosh sahifa'),
        blocks: [
          createBlock('navbar', {
            content: { ru: { brand: 'TEZKOR', links: [{ label: 'Услуги', href: '#features' }, { label: 'Тарифы', href: '#pricing' }, { label: 'Контакты', href: '#contacts' }], cta: 'Рассчитать' }, uz: { brand: 'TEZKOR', links: [{ label: 'Xizmatlar', href: '#features' }, { label: 'Tariflar', href: '#pricing' }, { label: 'Aloqa', href: '#contacts' }], cta: 'Hisoblash' } },
            style: { theme: 'dark', buttonRadius: 4, headingSize: 22, headingWeight: 800, letterSpacing: 4 },
          }),
          createBlock('hero', {
            content: {
              ru: { eyebrow: 'Грузоперевозки по Центральной Азии', title: 'Довезём груз из Ташкента в Алматы за 48 часов', subtitle: 'Собственный парк из 86 тягачей, GPS-трекинг в Telegram-боте и страхование груза включено в стоимость.', primary: 'Рассчитать стоимость', secondary: 'Смотреть маршруты' },
              uz: { eyebrow: 'Markaziy Osiyo bo‘ylab yuk tashish', title: 'Yukni Toshkentdan Olmaotaga 48 soatda yetkazamiz', subtitle: '86 ta tyagachdan iborat o‘z parkimiz, Telegram-botda GPS-kuzatuv va yuk sug‘urtasi narxga kiritilgan.', primary: 'Narxni hisoblash', secondary: 'Yo‘nalishlarni ko‘rish' },
            },
            media: { image: '/builtin/truck.svg' },
            style: { theme: 'dark', headingSize: 60, headingWeight: 800, letterSpacing: -2, minHeight: 640, buttonRadius: 4, cardRadius: 6, layout: 'text-left' },
            mobile: { minHeight: 0, headingSize: 32, letterSpacing: -1 },
          }),
          createBlock('stats', {
            content: { ru: { title: '', items: [{ value: '86', label: 'тягачей в парке' }, { value: '48 ч', label: 'Ташкент — Алматы' }, { value: '99,2%', label: 'грузов без претензий' }, { value: '7', label: 'стран маршрутов' }] }, uz: { title: '', items: [{ value: '86', label: 'parkdagi tyagach' }, { value: '48 soat', label: 'Toshkent — Olmaota' }, { value: '99,2%', label: 'e’tirozsiz yuklar' }, { value: '7', label: 'yo‘nalish davlati' }] } },
            style: { theme: 'accent', headingSize: 54, headingWeight: 800, letterSpacing: -2, paddingTop: 56, paddingBottom: 56 },
          }),
          createBlock('features', {
            content: {
              ru: { eyebrow: 'Услуги', title: 'Всё для поставки — в одном договоре', subtitle: '', items: [{ title: 'FTL и LTL', text: 'Полная фура или догруз от 1 паллеты.' }, { title: 'Таможня', text: 'Брокер в штате, декларация за 2 часа.' }, { title: 'Склад в Ташкенте', text: '4 800 м², ответственное хранение.' }, { title: 'Рефрижераторы', text: 'Перевозка от −20 до +25 °C.' }] },
              uz: { eyebrow: 'Xizmatlar', title: 'Yetkazib berish uchun hammasi — bitta shartnomada', subtitle: '', items: [{ title: 'FTL va LTL', text: 'To‘liq fura yoki 1 palletdan qo‘shimcha yuk.' }, { title: 'Bojxona', text: 'Shtatdagi broker, deklaratsiya 2 soatda.' }, { title: 'Toshkentdagi ombor', text: '4 800 m², mas’uliyatli saqlash.' }, { title: 'Refrijeratorlar', text: '−20 dan +25 °C gacha tashish.' }] },
            },
            style: { columns: 4, cardRadius: 6, headingWeight: 800, headingSize: 40, letterSpacing: -1 },
          }),
          createBlock('about', {
            content: {
              ru: { eyebrow: 'Маршруты', title: 'Отслеживайте груз в реальном времени', text: 'Бот присылает геопозицию машины каждые 30 минут и фото документов на каждой границе.', bullets: [{ text: 'Ташкент — Самарканд — Бухара — Туркменабат' }, { text: 'Ташкент — Алматы — Урумчи' }], button: 'Подключить бота' },
              uz: { eyebrow: 'Yo‘nalishlar', title: 'Yukni real vaqtda kuzating', text: 'Bot har 30 daqiqada mashina joylashuvini va har bir chegarada hujjatlar suratini yuboradi.', bullets: [{ text: 'Toshkent — Samarqand — Buxoro — Turkmanobod' }, { text: 'Toshkent — Olmaota — Urumchi' }], button: 'Botni ulash' },
            },
            media: { image: '/builtin/route.svg' },
            style: { theme: 'dark', cardRadius: 6, buttonRadius: 4, headingWeight: 800 },
          }),
          createBlock('pricing', {
            content: {
              ru: { title: 'Тарифы на перевозку', subtitle: 'Стоимость за рейс в сумах, включая страхование.', items: [{ name: 'Догруз', price: '2 400 000', period: 'за паллету', features: 'Ташкент — Алматы\nОтправка 2 раза в неделю', cta: 'Заказать' }, { name: 'Фура 20 т', price: '18 500 000', period: 'за рейс', features: 'Подача за 24 часа\nGPS-трекинг\nСопровождение', cta: 'Заказать' }, { name: 'Контракт', price: 'от 150 млн', period: 'в месяц', features: 'Выделенный парк\nСклад и таможня', cta: 'Обсудить' }] },
              uz: { title: 'Tashish tariflari', subtitle: 'Bir reys narxi so‘mda, sug‘urta bilan.', items: [{ name: 'Qo‘shimcha yuk', price: '2 400 000', period: 'pallet uchun', features: 'Toshkent — Olmaota\nHaftasiga 2 marta jo‘natish', cta: 'Buyurtma' }, { name: 'Fura 20 t', price: '18 500 000', period: 'reys uchun', features: '24 soatda yetib kelish\nGPS-kuzatuv\nKuzatib borish', cta: 'Buyurtma' }, { name: 'Shartnoma', price: '150 mln dan', period: 'oyiga', features: 'Ajratilgan park\nOmbor va bojxona', cta: 'Muhokama' }] },
            },
            style: { cardRadius: 6, buttonRadius: 4, headingWeight: 800, letterSpacing: -1 },
          }),
          createBlock('cta', {
            content: { ru: { title: 'Отправьте маршрут — посчитаем за 15 минут', text: 'Укажите откуда, куда и вес груза. Ответим в Telegram или по телефону.', button: 'Получить расчёт', note: '+998 71 205-48-48' }, uz: { title: 'Yo‘nalishni yuboring — 15 daqiqada hisoblaymiz', text: 'Qayerdan, qayerga va yuk og‘irligini ko‘rsating. Telegram yoki telefon orqali javob beramiz.', button: 'Hisob-kitob olish', note: '+998 71 205-48-48' } },
            style: { theme: 'accent', buttonRadius: 4, headingWeight: 800, letterSpacing: -1 },
          }),
          createBlock('footer', {
            content: { ru: { brand: 'TEZKOR', text: 'ООО «Tezkor Logistika», Ташкент, Сергелийский р-н, ул. Янги Сергели, 1.', links: [{ label: 'Telegram', href: 'https://t.me/' }, { label: 'LinkedIn', href: 'https://linkedin.com/' }], copyright: '© 2026 Tezkor Logistika' }, uz: { brand: 'TEZKOR', text: '«Tezkor Logistika» MChJ, Toshkent, Sergeli tumani, Yangi Sergeli ko‘chasi, 1.', links: [{ label: 'Telegram', href: 'https://t.me/' }, { label: 'LinkedIn', href: 'https://linkedin.com/' }], copyright: '© 2026 Tezkor Logistika' } },
            style: { letterSpacing: 4, headingWeight: 800 },
          }),
        ],
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
