import { createBlock } from '../blocks';
import type { Project } from '../types';
import { uid } from '../utils';
import { L, cat, item } from './helpers';

function nav() {
  return createBlock('navbar', {
    content: {
      ru: { brand: 'Samarqand Audit', links: [{ label: 'Главная', href: 'index.html' }, { label: 'Услуги', href: 'uslugi.html' }, { label: 'Публикации', href: 'index.html#feed' }], cta: 'Консультация' },
      uz: { brand: 'Samarqand Audit', links: [{ label: 'Bosh sahifa', href: 'index.html' }, { label: 'Xizmatlar', href: 'uslugi.html' }, { label: 'Nashrlar', href: 'index.html#feed' }], cta: 'Maslahat' },
    },
    style: { headingSize: 22, headingWeight: 600, buttonRadius: 2, borderWidth: 0 },
  });
}

function footer() {
  return createBlock('footer', {
    content: {
      ru: { brand: 'Samarqand Audit', text: 'Аудиторская организация. Лицензия Министерства финансов РУз № 00987.', links: [{ label: 'Услуги', href: 'uslugi.html' }, { label: 'Telegram', href: 'https://t.me/' }], copyright: '© 2026 ООО «Samarqand Audit»' },
      uz: { brand: 'Samarqand Audit', text: 'Auditorlik tashkiloti. O‘zR Moliya vazirligi litsenziyasi № 00987.', links: [{ label: 'Xizmatlar', href: 'uslugi.html' }, { label: 'Telegram', href: 'https://t.me/' }], copyright: '© 2026 «Samarqand Audit» MChJ' },
    },
    style: { headingWeight: 600 },
  });
}

export function corporateTemplate(): Project {
  return {
    id: uid('p'),
    name: 'Samarqand Audit',
    niche: 'corporate',
    templateId: 'corporate',
    theme: { ink: '#14213D', paper: '#F7F5F0', surface: '#ECE7DC', dark: '#14213D', darkInk: '#F3EFE6', accent: '#A8834B', accentInk: '#FFFFFF', headingFont: 'serif', bodyFont: 'sans' },
    categories: [cat('nalogi', 'Налоги', 'Soliqlar'), cat('msfo', 'МСФО', 'MHXS')],
    items: [
      item({ slug: 'nds-2027-izmeneniya', kind: 'article', cat: 'nalogi', image: '/builtin/audit.svg', date: '2026-12-11',
        title: ['НДС в 2027 году: что изменится для малого бизнеса', '2027-yilda QQS: kichik biznes uchun nima o‘zgaradi'],
        excerpt: ['Порог обязательной регистрации плательщиком НДС снижается до 1 млрд сумов.', 'QQS to‘lovchisi sifatida majburiy ro‘yxatdan o‘tish chegarasi 1 mlrd so‘mgacha tushiriladi.'],
        body: ['С 1 января 2027 года предприятия с оборотом свыше 1 млрд сумов обязаны встать на учёт по НДС. Рассказываем, как подготовить учётную политику.', '2027-yil 1-yanvardan aylanmasi 1 mlrd so‘mdan ortiq korxonalar QQS bo‘yicha hisobga turishi shart. Hisob siyosatini qanday tayyorlashni aytib beramiz.'] }),
      item({ slug: 'perehod-na-msfo', kind: 'article', cat: 'msfo', image: '/builtin/meeting.svg', date: '2026-11-28',
        title: ['Переход на МСФО: план на 6 месяцев', 'MHXSga o‘tish: 6 oylik reja'],
        excerpt: ['Пошаговый график для акционерных обществ и банков.', 'Aksiyadorlik jamiyatlari va banklar uchun bosqichma-bosqich jadval.'],
        body: ['Начните с инвентаризации учётных политик и трансформационной таблицы за предыдущий год.', 'O‘tgan yil uchun hisob siyosatlarini inventarizatsiya qilish va transformatsiya jadvalidan boshlang.'] }),
      item({ slug: 'transfernoe-tsenoobrazovanie', kind: 'article', cat: 'nalogi', image: '/builtin/building.svg', date: '2026-11-14',
        title: ['Трансфертное ценообразование: кто сдаёт отчёт', 'Transfer narxlari: hisobotni kim topshiradi'],
        excerpt: ['Сделки со связанными лицами свыше 10 млрд сумов требуют документации.', '10 mlrd so‘mdan ortiq bog‘liq shaxslar bilan bitimlar hujjatlashtirishni talab qiladi.'],
        body: ['Срок подачи уведомления — до 1 апреля года, следующего за отчётным.', 'Xabarnomani topshirish muddati — hisobot yilidan keyingi yilning 1-apreligacha.'] }),
    ],
    pages: [
      {
        id: uid('pg'),
        slug: 'index',
        title: L('Главная', 'Bosh sahifa'),
        blocks: [
          nav(),
          createBlock('hero', {
            content: {
              ru: { eyebrow: 'Аудит · Налоги · МСФО', title: 'Финансовая отчётность, которой доверяют банки и инвесторы', subtitle: 'Проводим обязательный и инициативный аудит, готовим компании к проверкам налоговой и переходу на МСФО. Работаем в Самарканде и Ташкенте с 2006 года.', primary: 'Запросить коммерческое предложение', secondary: 'Наши услуги' },
              uz: { eyebrow: 'Audit · Soliqlar · MHXS', title: 'Banklar va investorlar ishonadigan moliyaviy hisobot', subtitle: 'Majburiy va tashabbuskor audit o‘tkazamiz, kompaniyalarni soliq tekshiruvlari va MHXSga o‘tishga tayyorlaymiz. 2006-yildan beri Samarqand va Toshkentda ishlaymiz.', primary: 'Tijorat taklifini so‘rash', secondary: 'Xizmatlarimiz' },
            },
            media: { image: '/builtin/building.svg' },
            style: { theme: 'dark', headingSize: 50, headingWeight: 500, layout: 'media-left', cardRadius: 2, buttonRadius: 2, gap: 64 },
          }),
          createBlock('stats', {
            content: { ru: { title: '', items: [{ value: '20 лет', label: 'на рынке аудита' }, { value: '410', label: 'клиентов' }, { value: '38', label: 'аттестованных аудиторов' }, { value: 'ACCA', label: 'сертификация команды' }] }, uz: { title: '', items: [{ value: '20 yil', label: 'audit bozorida' }, { value: '410', label: 'mijoz' }, { value: '38', label: 'attestatsiyadan o‘tgan auditor' }, { value: 'ACCA', label: 'jamoa sertifikati' }] } },
            style: { theme: 'light', headingWeight: 500, headingSize: 44, borderWidth: 0, alignX: 'left' },
          }),
          createBlock('features', {
            content: {
              ru: { eyebrow: 'Направления', title: 'Чем мы помогаем', subtitle: 'Каждый проект ведёт партнёр фирмы — от первого звонка до подписания заключения.', items: [{ title: 'Обязательный аудит', text: 'Для АО, банков, страховых компаний и предприятий с иностранным капиталом.' }, { title: 'Налоговый консалтинг', text: 'Сопровождение проверок, споры, оптимизация в рамках закона.' }, { title: 'Трансформация в МСФО', text: 'Первая отчётность по МСФО и обучение бухгалтерии.' }] },
              uz: { eyebrow: 'Yo‘nalishlar', title: 'Qanday yordam beramiz', subtitle: 'Har bir loyihani firma hamkori olib boradi — birinchi qo‘ng‘iroqdan xulosani imzolashgacha.', items: [{ title: 'Majburiy audit', text: 'AJ, banklar, sug‘urta kompaniyalari va xorijiy kapitalli korxonalar uchun.' }, { title: 'Soliq maslahati', text: 'Tekshiruvlarni kuzatish, nizolar, qonun doirasida optimallashtirish.' }, { title: 'MHXSga transformatsiya', text: 'MHXS bo‘yicha birinchi hisobot va buxgalteriyani o‘qitish.' }] },
            },
            style: { theme: 'muted', cardRadius: 2, headingWeight: 500 },
          }),
          createBlock('testimonials', {
            content: { ru: { title: 'Отзывы клиентов', items: [{ quote: 'Аудит прошёл без остановки работы бухгалтерии, а замечания были по делу и с готовыми решениями.', name: 'Шерзод Абдуллаев', role: 'финансовый директор, «Zarafshon Agro»' }, { quote: 'Помогли перейти на МСФО за пять месяцев к выходу на кредит ЕБРР.', name: 'Мадина Расулова', role: 'главный бухгалтер, «Silk Road Hotels»' }] }, uz: { title: 'Mijozlar fikrlari', items: [{ quote: 'Audit buxgalteriya ishini to‘xtatmasdan o‘tdi, izohlar esa o‘rinli va tayyor yechimlar bilan edi.', name: 'Sherzod Abdullayev', role: 'moliya direktori, «Zarafshon Agro»' }, { quote: 'YeTTB kreditiga chiqish uchun besh oyda MHXSga o‘tishga yordam berishdi.', name: 'Madina Rasulova', role: 'bosh buxgalter, «Silk Road Hotels»' }] } },
            style: { theme: 'light', cardRadius: 2, headingWeight: 500 },
          }),
          createBlock('feed', {
            content: { ru: { eyebrow: 'Публикации', title: 'Разборы для бухгалтеров и директоров', allLabel: 'Все темы', moreLabel: 'Читать' }, uz: { eyebrow: 'Nashrlar', title: 'Buxgalterlar va direktorlar uchun tahlillar', allLabel: 'Barcha mavzular', moreLabel: 'O‘qish' } },
            style: { theme: 'muted', cardRadius: 2, headingWeight: 500 },
            props: { limit: 3, showFilter: true },
          }),
          createBlock('contacts', {
            content: { ru: { title: 'Офисы', address: 'Самарканд, ул. Регистан, 12\nТашкент, ул. Амира Темура, 107Б', phone: '+998 66 233-10-10', email: 'office@samarqandaudit.uz', hours: 'Пн–Пт, 9:00–18:00' }, uz: { title: 'Ofislar', address: 'Samarqand, Registon ko‘chasi, 12\nToshkent, Amir Temur ko‘chasi, 107B', phone: '+998 66 233-10-10', email: 'office@samarqandaudit.uz', hours: 'Du–Ju, 9:00–18:00' } },
            style: { cardRadius: 2, headingWeight: 500 },
          }),
          footer(),
        ],
      },
      {
        id: uid('pg'),
        slug: 'uslugi',
        title: L('Услуги', 'Xizmatlar'),
        blocks: [
          nav(),
          createBlock('about', {
            content: {
              ru: { eyebrow: 'Услуги', title: 'Аудит под ключ', text: 'Согласуем объём работ и фиксированную стоимость до начала проверки. Сроки — от 3 недель.', bullets: [{ text: 'Планирование и оценка рисков' }, { text: 'Выездная проверка и тестирование контролей' }, { text: 'Аудиторское заключение и письмо руководству' }], button: 'Обсудить проект' },
              uz: { eyebrow: 'Xizmatlar', title: 'To‘liq audit', text: 'Tekshiruv boshlanishidan oldin ish hajmi va qat’iy narxni kelishamiz. Muddatlar — 3 haftadan.', bullets: [{ text: 'Rejalashtirish va xavflarni baholash' }, { text: 'Joyida tekshiruv va nazoratlarni sinash' }, { text: 'Auditorlik xulosasi va rahbariyatga xat' }], button: 'Loyihani muhokama qilish' },
            },
            media: { image: '/builtin/audit.svg' },
            style: { cardRadius: 2, buttonRadius: 2, headingWeight: 500 },
          }),
          createBlock('pricing', {
            content: {
              ru: { title: 'Ориентировочная стоимость', subtitle: 'Итоговая цена зависит от оборота и количества операций.', items: [{ name: 'Малый бизнес', price: '12 000 000', period: 'за проект', features: 'Оборот до 10 млрд сумов\nЗаключение за 3 недели', cta: 'Заказать' }, { name: 'Средний бизнес', price: '35 000 000', period: 'за проект', features: 'Оборот до 100 млрд сумов\nПисьмо руководству', cta: 'Заказать' }, { name: 'АО и банки', price: 'по запросу', period: '', features: 'Аудит по МСФО\nПроверка ПОД/ФТ', cta: 'Запросить' }] },
              uz: { title: 'Taxminiy narx', subtitle: 'Yakuniy narx aylanma va operatsiyalar soniga bog‘liq.', items: [{ name: 'Kichik biznes', price: '12 000 000', period: 'loyiha uchun', features: '10 mlrd so‘mgacha aylanma\nXulosa 3 haftada', cta: 'Buyurtma' }, { name: 'O‘rta biznes', price: '35 000 000', period: 'loyiha uchun', features: '100 mlrd so‘mgacha aylanma\nRahbariyatga xat', cta: 'Buyurtma' }, { name: 'AJ va banklar', price: 'so‘rov bo‘yicha', period: '', features: 'MHXS bo‘yicha audit\nJGQ/TMQ tekshiruvi', cta: 'So‘rash' }] },
            },
            style: { theme: 'muted', cardRadius: 2, buttonRadius: 2, headingWeight: 500 },
          }),
          createBlock('cta', {
            content: { ru: { title: 'Первая консультация — бесплатно', text: 'Партнёр фирмы оценит объём работ и риски за 30 минут.', button: 'Записаться', note: '+998 66 233-10-10' }, uz: { title: 'Birinchi maslahat — bepul', text: 'Firma hamkori ish hajmi va xavflarni 30 daqiqada baholaydi.', button: 'Yozilish', note: '+998 66 233-10-10' } },
            style: { theme: 'dark', buttonRadius: 2, headingWeight: 500 },
          }),
          footer(),
        ],
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
