import { createBlock } from '../blocks';
import type { Project } from '../types';
import { uid } from '../utils';
import { L, cat, item } from './helpers';

export function shopTemplate(): Project {
  return {
    id: uid('p'),
    name: 'Rishton Sopol',
    niche: 'shop',
    templateId: 'shop',
    theme: { ink: '#2A1D16', paper: '#FBF6EE', surface: '#F2E7D6', dark: '#1E3A6B', darkInk: '#F6EFE3', accent: '#C2552B', accentInk: '#FFFFFF', headingFont: 'serif', bodyFont: 'sans' },
    categories: [cat('posuda', 'Посуда', 'Idish-tovoq'), cat('dekor', 'Декор', 'Dekor'), cat('tekstil', 'Текстиль', 'To‘qimachilik')],
    items: [
      item({ slug: 'lagan-kobalt-38', kind: 'product', cat: 'posuda', image: '/builtin/lagan.svg', price: 1290000, date: '2026-12-10', badge: ['Хит', 'Xit'],
        title: ['Ляган «Кобальт», 38 см', 'Lagan «Kobalt», 38 sm'], excerpt: ['Ручная роспись, глазурь ишкор. Для плова на 8–10 персон.', 'Qo‘lda bezatilgan, ishqor sirli. 8–10 kishilik palov uchun.'],
        body: ['Ляган расписан мастером Алишером Назировым в технике «чизма». Глазурь на основе золы растений даёт характерный бирюзовый оттенок.\n\nДиаметр 38 см, вес 2,4 кг. Можно мыть в посудомоечной машине.', 'Lagan usta Alisher Nazirov tomonidan «chizma» uslubida bezatilgan. O‘simlik kuliga asoslangan sir o‘ziga xos firuza rang beradi.\n\nDiametri 38 sm, og‘irligi 2,4 kg. Idish yuvish mashinasida yuvish mumkin.'] }),
      item({ slug: 'choynak-firuza', kind: 'product', cat: 'posuda', image: '/builtin/choynak.svg', price: 485000, date: '2026-12-09',
        title: ['Чайник «Фируза», 1,2 л', 'Choynak «Firuza», 1,2 l'], excerpt: ['Классическая форма, медная крышка с узором.', 'Klassik shakl, naqshli mis qopqoq.'],
        body: ['Объём 1,2 литра — на 6 пиал. Внутреннее покрытие пищевой глазурью без свинца.', 'Hajmi 1,2 litr — 6 piyola uchun. Ichki qismi qo‘rg‘oshinsiz oziq-ovqat siri bilan qoplangan.'] }),
      item({ slug: 'piyola-nabor-6', kind: 'product', cat: 'posuda', image: '/builtin/piyola.svg', price: 360000, date: '2026-12-08', badge: ['−15%', '−15%'],
        title: ['Набор пиал, 6 шт.', 'Piyolalar to‘plami, 6 dona'], excerpt: ['Белая глина, синий орнамент «бодом».', 'Oq loy, ko‘k «bodom» naqshi.'],
        body: ['Каждая пиала — 180 мл. Набор упакован в подарочную коробку из крафт-картона.', 'Har bir piyola — 180 ml. To‘plam kraft kartondan sovg‘a qutisiga qadoqlangan.'] }),
      item({ slug: 'kosa-bolshaya', kind: 'product', cat: 'posuda', image: '/builtin/kosa.svg', price: 220000, date: '2026-12-07',
        title: ['Коса для шурпы, 0,8 л', 'Sho‘rva uchun kosa, 0,8 l'], excerpt: ['Глубокая форма, держит тепло.', 'Chuqur shakl, issiqni saqlaydi.'],
        body: ['Толстые стенки сохраняют температуру блюда до 20 минут.', 'Qalin devorlar taom haroratini 20 daqiqagacha saqlaydi.'] }),
      item({ slug: 'kuza-terrakota', kind: 'product', cat: 'dekor', image: '/builtin/kuza.svg', price: 740000, date: '2026-12-06',
        title: ['Кувшин «Терракота», 45 см', 'Ko‘za «Terrakota», 45 sm'], excerpt: ['Интерьерный кувшин из красной глины.', 'Qizil loydan interyer ko‘zasi.'],
        body: ['Подходит для сухоцветов. Не предназначен для воды.', 'Quritilgan gullar uchun mos. Suv uchun mo‘ljallanmagan.'] }),
      item({ slug: 'suzani-nurata', kind: 'product', cat: 'tekstil', image: '/builtin/suzani.svg', price: 4800000, date: '2026-12-05', badge: ['Ручная работа', 'Qo‘l mehnati'],
        title: ['Сюзане «Нурата», 180×140', 'So‘zana «Nurota», 180×140'], excerpt: ['Шёлковая вышивка по хлопку, 3 месяца работы.', 'Paxtaga ipak kashta, 3 oylik mehnat.'],
        body: ['Вышито вручную мастерицами из Нураты. Натуральные красители: марена, индиго, гранат.', 'Nurotalik hunarmand ayollar tomonidan qo‘lda tikilgan. Tabiiy bo‘yoqlar: ro‘yan, indigo, anor.'] }),
    ],
    pages: [
      {
        id: uid('pg'),
        slug: 'index',
        title: L('Главная', 'Bosh sahifa'),
        blocks: [
          createBlock('navbar', {
            content: { ru: { brand: 'Rishton Sopol', links: [{ label: 'Каталог', href: '#feed' }, { label: 'О мастерской', href: '#about' }, { label: 'Доставка', href: '#contacts' }], cta: 'Корзина · 0' }, uz: { brand: 'Rishton Sopol', links: [{ label: 'Katalog', href: '#feed' }, { label: 'Ustaxona haqida', href: '#about' }, { label: 'Yetkazib berish', href: '#contacts' }], cta: 'Savat · 0' } },
            style: { buttonRadius: 999, headingSize: 24, headingWeight: 600 },
          }),
          createBlock('hero', {
            content: {
              ru: { eyebrow: 'Керамика из Риштана', title: 'Посуда, которую передают по наследству', subtitle: 'Каждый ляган и пиалу расписывают вручную в нашей мастерской в Ферганской долине. Доставка по Узбекистану — 2–4 дня.', primary: 'Перейти в каталог', secondary: 'Как мы работаем' },
              uz: { eyebrow: 'Rishton kulolchiligi', title: 'Avloddan avlodga o‘tadigan idishlar', subtitle: 'Har bir lagan va piyola Farg‘ona vodiysidagi ustaxonamizda qo‘lda bezatiladi. O‘zbekiston bo‘ylab yetkazib berish — 2–4 kun.', primary: 'Katalogga o‘tish', secondary: 'Qanday ishlaymiz' },
            },
            media: { image: '/builtin/lagan.svg' },
            style: { theme: 'muted', headingSize: 58, headingWeight: 600, cardRadius: 24, buttonRadius: 999, radius: 0 },
          }),
          createBlock('feed', {
            content: { ru: { eyebrow: 'Каталог', title: 'Новинки мастерской', allLabel: 'Все товары', moreLabel: 'Купить' }, uz: { eyebrow: 'Katalog', title: 'Ustaxona yangiliklari', allLabel: 'Barcha mahsulotlar', moreLabel: 'Sotib olish' } },
            style: { cardRadius: 18, buttonRadius: 999, columns: 3, gap: 24, headingWeight: 600 },
            props: { limit: 6, showFilter: true },
          }),
          createBlock('about', {
            content: {
              ru: { eyebrow: 'Мастерская', title: 'Шесть поколений гончаров', text: 'Наша семья работает с риштанской глиной с 1890-х годов. Мы сохраняем технологию глазури ишкор и обучаем молодых мастеров.', bullets: [{ text: 'Только натуральные красители' }, { text: 'Обжиг в дровяной печи' }, { text: 'Гарантия на роспись — 5 лет' }], button: 'Записаться на мастер-класс' },
              uz: { eyebrow: 'Ustaxona', title: 'Olti avlod kulollar', text: 'Oilamiz 1890-yillardan beri Rishton loyi bilan ishlaydi. Biz ishqor sir texnologiyasini saqlab, yosh ustalarni o‘qitamiz.', bullets: [{ text: 'Faqat tabiiy bo‘yoqlar' }, { text: 'O‘tin pechida pishirish' }, { text: 'Naqshga 5 yil kafolat' }], button: 'Mahorat darsiga yozilish' },
            },
            media: { image: '/builtin/kuza.svg' },
            style: { cardRadius: 24, buttonRadius: 999, headingWeight: 600 },
          }),
          createBlock('features', {
            content: {
              ru: { eyebrow: '', title: 'Покупать у нас удобно', subtitle: '', items: [{ title: 'Доставка 2–4 дня', text: 'По Ташкенту — бесплатно от 500 000 сумов.' }, { title: 'Оплата Click и Payme', text: 'Или наличными курьеру при получении.' }, { title: 'Бережная упаковка', text: 'Каждое изделие в пенопласте и коробке.' }] },
              uz: { eyebrow: '', title: 'Biz bilan xarid qilish qulay', subtitle: '', items: [{ title: 'Yetkazish 2–4 kun', text: 'Toshkent bo‘ylab 500 000 so‘mdan bepul.' }, { title: 'Click va Payme orqali to‘lov', text: 'Yoki olganda kuryerga naqd pul.' }, { title: 'Ehtiyotkor qadoqlash', text: 'Har bir buyum penoplast va qutida.' }] },
            },
            style: { theme: 'dark', cardRadius: 18, headingWeight: 600, headingSize: 32 },
          }),
          createBlock('contacts', {
            content: { ru: { title: 'Магазин и самовывоз', address: 'Ферганская обл., Риштан, ул. Мустакиллик, 42', phone: '+998 90 555-12-34', email: 'shop@rishtonsopol.uz', hours: 'Ежедневно, 9:00–19:00' }, uz: { title: 'Do‘kon va olib ketish', address: 'Farg‘ona vil., Rishton, Mustaqillik ko‘chasi, 42', phone: '+998 90 555-12-34', email: 'shop@rishtonsopol.uz', hours: 'Har kuni, 9:00–19:00' } },
            style: { cardRadius: 18 },
          }),
          createBlock('footer', {
            content: { ru: { brand: 'Rishton Sopol', text: 'Керамическая мастерская семьи Назировых.', links: [{ label: 'Instagram', href: 'https://instagram.com/' }, { label: 'Telegram', href: 'https://t.me/' }], copyright: '© 2026 Rishton Sopol' }, uz: { brand: 'Rishton Sopol', text: 'Nazirovlar oilasining kulolchilik ustaxonasi.', links: [{ label: 'Instagram', href: 'https://instagram.com/' }, { label: 'Telegram', href: 'https://t.me/' }], copyright: '© 2026 Rishton Sopol' } },
            style: { headingWeight: 600 },
          }),
        ],
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
