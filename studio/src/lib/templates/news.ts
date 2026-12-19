import { createBlock } from '../blocks';
import type { Project } from '../types';
import { uid } from '../utils';
import { L, cat, item } from './helpers';

export function newsTemplate(): Project {
  return {
    id: uid('p'),
    name: 'Kundalik',
    niche: 'news',
    templateId: 'news',
    theme: { ink: '#111111', paper: '#FFFFFF', surface: '#F3F2EF', dark: '#111111', darkInk: '#F5F5F2', accent: '#D7261E', accentInk: '#FFFFFF', headingFont: 'serif', bodyFont: 'sans' },
    categories: [cat('ekonomika', 'Экономика', 'Iqtisodiyot'), cat('obshchestvo', 'Общество', 'Jamiyat'), cat('tehnologii', 'Технологии', 'Texnologiyalar'), cat('sport', 'Спорт', 'Sport')],
    items: [
      item({ slug: 'eksport-plodoovoshchnoy-produktsii', kind: 'article', cat: 'ekonomika', image: '/builtin/bazaar.svg', date: '2026-12-18', badge: ['Главное', 'Asosiy'],
        title: ['Экспорт плодоовощной продукции вырос на 18% за 11 месяцев', 'Meva-sabzavot eksporti 11 oyda 18 foizga oshdi'],
        excerpt: ['Основной рост пришёлся на поставки сухофруктов в Казахстан и страны ЕС.', 'Asosiy o‘sish Qozog‘iston va YeI mamlakatlariga quruq meva yetkazib berishga to‘g‘ri keldi.'],
        body: ['По данным Агентства статистики, с января по ноябрь экспорт плодоовощной продукции составил 1,42 млрд долларов.\n\nКрупнейшими покупателями остаются Казахстан, Россия и Китай. Поставки в страны Евросоюза выросли почти вдвое благодаря сертификации по стандарту GlobalG.A.P.', 'Statistika agentligi ma’lumotlariga ko‘ra, yanvar–noyabr oylarida meva-sabzavot eksporti 1,42 mlrd dollarni tashkil etdi.\n\nYirik xaridorlar Qozog‘iston, Rossiya va Xitoy bo‘lib qolmoqda. GlobalG.A.P. standarti bo‘yicha sertifikatlash tufayli Yevropa Ittifoqi mamlakatlariga yetkazib berish deyarli ikki baravar oshdi.'] }),
      item({ slug: 'novye-avtobusnye-marshruty', kind: 'article', cat: 'obshchestvo', image: '/builtin/city.svg', date: '2026-12-17',
        title: ['В Ташкенте запускают 12 новых автобусных маршрутов', 'Toshkentda 12 ta yangi avtobus yo‘nalishi ishga tushiriladi'],
        excerpt: ['Маршруты свяжут новые жилые массивы Сергели и Янгихаёта с метро.', 'Yo‘nalishlar Sergeli va Yangihayotdagi yangi turar-joy massivlarini metro bilan bog‘laydi.'],
        body: ['С 1 января на линии выйдут 140 электробусов. Интервал движения в часы пик составит 7–9 минут.\n\nОплата проезда доступна по карте ATTO и через QR-код в мобильных приложениях банков.', '1-yanvardan boshlab liniyalarga 140 ta elektrobus chiqadi. Tig‘iz soatlarda harakat oralig‘i 7–9 daqiqani tashkil etadi.\n\nYo‘l haqini ATTO kartasi va banklarning mobil ilovalaridagi QR-kod orqali to‘lash mumkin.'] }),
      item({ slug: 'it-park-rezidenty-2026', kind: 'article', cat: 'tehnologii', image: '/builtin/tech.svg', date: '2026-12-16',
        title: ['Число резидентов IT Park превысило 2 500 компаний', 'IT Park rezidentlari soni 2 500 kompaniyadan oshdi'],
        excerpt: ['Экспорт IT-услуг по итогам года ожидается на уровне 1 млрд долларов.', 'Yil yakuniga ko‘ra IT-xizmatlar eksporti 1 mlrd dollar darajasida kutilmoqda.'],
        body: ['Больше половины новых резидентов — компании из регионов. Самые быстрорастущие направления — аутсорсинг разработки и финтех.', 'Yangi rezidentlarning yarmidan ko‘pi — viloyatlardagi kompaniyalar. Eng tez o‘sayotgan yo‘nalishlar — dasturiy ta’minot autsorsingi va fintex.'] }),
      item({ slug: 'futbol-superliga-final', kind: 'article', cat: 'sport', image: '/builtin/sport.svg', date: '2026-12-15',
        title: ['Финал Суперлиги пройдёт на стадионе «Бунёдкор»', 'Superliga finali «Bunyodkor» stadionida o‘tadi'],
        excerpt: ['Билеты поступят в продажу в понедельник, цены — от 30 000 сумов.', 'Chiptalar dushanba kuni sotuvga chiqadi, narxlar — 30 000 so‘mdan.'],
        body: ['Матч начнётся в 19:00. Организаторы рекомендуют приезжать заранее: досмотр на входе займёт около 20 минут.', 'O‘yin soat 19:00 da boshlanadi. Tashkilotchilar oldinroq kelishni tavsiya qiladi: kirishdagi ko‘rik taxminan 20 daqiqa davom etadi.'] }),
      item({ slug: 'urozhay-pshenitsy', kind: 'article', cat: 'ekonomika', image: '/builtin/wheat.svg', date: '2026-12-14',
        title: ['Фермеры Кашкадарьи собрали рекордный урожай пшеницы', 'Qashqadaryo fermerlari rekord bug‘doy hosilini yig‘di'],
        excerpt: ['Средняя урожайность составила 68 центнеров с гектара.', 'O‘rtacha hosildorlik gektaridan 68 sentnerni tashkil etdi.'],
        body: ['Рост связан с переходом на капельное орошение и новыми сортами семян местной селекции.', 'O‘sish tomchilatib sug‘orishga o‘tish va mahalliy seleksiyaning yangi urug‘ navlari bilan bog‘liq.'] }),
      item({ slug: 'remeslennye-masterskie-rishtan', kind: 'article', cat: 'obshchestvo', image: '/builtin/lagan.svg', date: '2026-12-12',
        title: ['Мастерские Риштана открылись для туристов круглый год', 'Rishton ustaxonalari sayyohlar uchun yil bo‘yi ochildi'],
        excerpt: ['Гости смогут сами расписать пиалу под руководством мастера.', 'Mehmonlar usta rahbarligida piyolani o‘zlari bezashlari mumkin.'],
        body: ['Мастер-классы проходят ежедневно с 10:00 до 17:00. Готовые изделия обжигают и отправляют почтой по всему Узбекистану.', 'Mahorat darslari har kuni 10:00 dan 17:00 gacha o‘tadi. Tayyor buyumlar pishiriladi va butun O‘zbekiston bo‘ylab pochta orqali yuboriladi.'] }),
    ],
    pages: [
      {
        id: uid('pg'),
        slug: 'index',
        title: L('Главная', 'Bosh sahifa'),
        blocks: [
          createBlock('navbar', {
            content: { ru: { brand: 'Kundalik', links: [{ label: 'Экономика', href: '#feed' }, { label: 'Общество', href: '#feed' }, { label: 'Спорт', href: '#feed' }], cta: 'Подписаться' }, uz: { brand: 'Kundalik', links: [{ label: 'Iqtisodiyot', href: '#feed' }, { label: 'Jamiyat', href: '#feed' }, { label: 'Sport', href: '#feed' }], cta: 'Obuna bo‘lish' } },
            style: { theme: 'light', borderWidth: 0, headingSize: 30, headingWeight: 700, paddingTop: 22, paddingBottom: 22, buttonRadius: 0 },
          }),
          createBlock('hero', {
            content: {
              ru: { eyebrow: 'Главное · 18 декабря', title: 'Экспорт плодоовощной продукции вырос на 18% за 11 месяцев', subtitle: 'Основной рост пришёлся на поставки сухофруктов в Казахстан и страны Евросоюза. Разбираем, какие регионы заработали больше всего.', primary: 'Читать материал', secondary: 'Все новости экономики' },
              uz: { eyebrow: 'Asosiy · 18-dekabr', title: 'Meva-sabzavot eksporti 11 oyda 18 foizga oshdi', subtitle: 'Asosiy o‘sish Qozog‘iston va Yevropa Ittifoqiga quruq meva yetkazib berishga to‘g‘ri keldi. Qaysi viloyatlar ko‘proq daromad qilganini tahlil qilamiz.', primary: 'Maqolani o‘qish', secondary: 'Barcha iqtisodiy yangiliklar' },
            },
            media: { image: '/builtin/bazaar.svg' },
            style: { headingSize: 52, headingWeight: 700, paddingTop: 40, paddingBottom: 56, cardRadius: 0, buttonRadius: 0, gap: 40, borderWidth: 0 },
          }),
          createBlock('feed', {
            content: { ru: { eyebrow: 'Лента', title: 'Свежие новости', allLabel: 'Все', moreLabel: 'Читать →' }, uz: { eyebrow: 'Lenta', title: 'So‘nggi yangiliklar', allLabel: 'Barchasi', moreLabel: 'O‘qish →' } },
            style: { headingSize: 30, cardRadius: 0, gap: 28, paddingTop: 40, theme: 'light' },
            props: { limit: 6, showFilter: true },
          }),
          createBlock('cta', {
            content: { ru: { title: 'Утренний дайджест в Telegram', text: 'Пять главных новостей дня — каждый будний день в 8:00.', button: 'Подписаться на канал', note: '@kundalik_news' }, uz: { title: 'Telegramda ertalabki dayjest', text: 'Kunning beshta asosiy yangiligi — har ish kuni soat 8:00 da.', button: 'Kanalga obuna bo‘lish', note: '@kundalik_news' } },
            style: { theme: 'dark', buttonRadius: 0, headingSize: 36 },
          }),
          createBlock('footer', {
            content: { ru: { brand: 'Kundalik', text: 'Независимое издание о жизни Узбекистана. Свидетельство СМИ № 1234.', links: [{ label: 'Telegram', href: 'https://t.me/' }, { label: 'О редакции', href: '#' }, { label: 'Реклама', href: '#' }], copyright: '© 2026 Kundalik. Перепечатка с активной ссылкой.' }, uz: { brand: 'Kundalik', text: 'O‘zbekiston hayoti haqidagi mustaqil nashr. OAV guvohnomasi № 1234.', links: [{ label: 'Telegram', href: 'https://t.me/' }, { label: 'Tahririyat', href: '#' }, { label: 'Reklama', href: '#' }], copyright: '© 2026 Kundalik. Faol havola bilan qayta nashr qilish mumkin.' } },
            style: { theme: 'light', borderWidth: 0, headingSize: 26 },
          }),
        ],
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
