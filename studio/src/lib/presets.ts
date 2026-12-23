import type { CustomBlock, CustomCategory, Lang } from './types';

/**
 * Ready-made animated sections shipped with the studio. They use the same HTML + Tailwind + data-field
 * format as blocks from the Chrome extension, so editing, translation, palette and export work unchanged.
 * Motion comes from public/motion.js: data-scene (pinned scroll scenes), data-reveal.
 *
 * - "Usta" scenes are original work for this studio and use its own illustrations.
 * - "Logo Marquee" is adapted from the MIT-licensed component by grootstudio on 21st.dev, see THIRD_PARTY.md.
 */

type T = (key: string, ru: string, uz: string) => string;

function preset(id: string, group: string, names: Record<Lang, string>, category: CustomCategory, designPrompt: string, build: (t: T) => string, sourceUrl = ''): CustomBlock {
  const fields: Record<Lang, Record<string, string>> = { ru: {}, uz: {} };
  const html = build((key, ru, uz) => {
    fields.ru[key] = ru;
    fields.uz[key] = uz;
    return `data-field="${key}"`;
  }).replace(/\n\s*/g, '\n').trim();
  return {
    id: `preset-${id}`,
    preset: group,
    names,
    name: names.ru,
    category,
    sourceUrl,
    domain: sourceUrl ? new URL(sourceUrl).hostname : '',
    previewImage: '',
    html,
    designPrompt,
    fields,
    translated: true,
    createdAt: '2026-12-23T00:00:00.000Z',
  };
}

const TITLE = 'text-[clamp(1.7rem,4cqw,3.4rem)] font-bold leading-[1.1]';
const PAD = 'px-4 sm:px-8 md:px-[5cqw]';
const USTA = 'Usta';

/* ---------------- Expanding picture ---------------- */

const expand = preset(
  'expand',
  USTA,
  { ru: 'Кадр раскрывается', uz: 'Kadr ochiladi' },
  'hero',
  'Секция закрепляется при прокрутке. Небольшой кадр в центре раскрывается на весь экран, две половины заголовка съезжаются поверх него, затем снизу выходят текст и кнопка.',
  (t) => `
<section data-pin data-scene="expand" style="--pin:260" class="relative bg-[#1d1511] text-white">
  <div class="sticky top-0 h-[calc(var(--vh,1svh)*100)] overflow-hidden">
    <div data-el="frame" class="absolute inset-0 overflow-hidden bg-neutral-900">
      <img ${t('image', '/builtin/bazaar.svg', '/builtin/bazaar.svg')} src="/builtin/bazaar.svg" alt="" class="h-full w-full max-w-none object-cover">
      <div data-el="shade" class="absolute inset-0 bg-[rgba(20,14,10,0.62)]"></div>
    </div>
    <div class="absolute inset-0 flex flex-col items-center justify-center ${PAD} text-center">
      <h2 class="text-[clamp(2.1rem,7.4cqw,7rem)] font-bold leading-[1.02] [text-shadow:0_2px_24px_rgb(0_0_0/0.35)]">
        <span ${t('line1', 'Сделано руками,', 'Qo‘lda yasalgan,')} data-el="a" class="block"></span>
        <span ${t('line2', 'видно вблизи', 'yaqindan ko‘rinadi')} data-el="b" class="block"></span>
      </h2>
      <div data-el="more" class="mt-7 grid justify-items-center gap-7">
        <p ${t('text', 'Каждая вещь проходит через одного мастера: от глины до последнего мазка.', 'Har bir buyum bitta usta qo‘lidan o‘tadi: loydan oxirgi bo‘yoqqacha.')} class="max-w-[34rem] text-[18px] leading-relaxed"></p>
        <a ${t('button', 'Посмотреть работы', 'Ishlarni ko‘rish')} href="#feed" class="rounded-lg bg-orange-600 px-6 py-3.5 text-[16px] font-bold text-white"></a>
      </div>
    </div>
  </div>
</section>`,
);

/* ---------------- Card stack ---------------- */

const STEPS = [
  ['lagan', 'Эскиз', 'Eskiz', 'Обсуждаем размер, цвет и узор. Рисунок присылаем в тот же день.', 'O‘lcham, rang va naqshni kelishamiz. Chizmani shu kuni yuboramiz.', 'bg-white'],
  ['kuza', 'Форма', 'Shakl', 'Мастер вытягивает изделие на круге. Потом оно сохнет неделю в тени.', 'Usta buyumni charxda yasaydi. So‘ng u bir hafta soyada quriydi.', 'bg-gray-50'],
  ['suzani', 'Роспись', 'Bo‘yash', 'Кисть, кобальт и глазурь. Двух одинаковых узоров не бывает.', 'Mo‘yqalam, kobalt va sir. Bir xil naqsh ikki marta chiqmaydi.', 'bg-orange-100'],
  ['choynak', 'Доставка', 'Yetkazish', 'Упаковываем в стружку и картон. Если разобьётся в пути, сделаем новое.', 'Qirindi va kartonga o‘raymiz. Yo‘lda sinsa, yangisini yasaymiz.', 'bg-white'],
];

const stack = preset(
  'stack',
  USTA,
  { ru: 'Стопка карточек', uz: 'Kartalar taxlami' },
  'features',
  'Этапы работы на крупных карточках. При прокрутке карточки прилипают и ложатся стопкой: предыдущая чуть уменьшается и поворачивается под следующей.',
  (t) => `
<section data-scene="stack" class="relative bg-gray-100 ${PAD} pb-28 pt-20 text-gray-900 md:pt-28">
  <h2 ${t('title', 'Четыре этапа до вашего стола', 'Dasturxoningizgacha to‘rt bosqich')} class="${TITLE} mx-auto max-w-[70rem]"></h2>
  <ol class="mx-auto mt-12 grid max-w-[70rem] gap-10">
    ${STEPS.map(
      ([img, ru, uz, bRu, bUz, bg], i) => `
    <li data-card class="sticky" style="top:calc(var(--vh,1svh)*12 + ${i * 14}px)">
      <div class="grid origin-top overflow-hidden rounded-2xl border border-black/10 ${bg} shadow-[0_24px_48px_-28px_rgba(0,0,0,0.35)] md:min-h-[calc(var(--vh,1svh)*58)] md:grid-cols-2">
        <div class="flex flex-col justify-between gap-8 p-7 md:p-12">
          <span class="text-[18px] font-bold text-orange-600">${i + 1} / ${STEPS.length}</span>
          <div>
            <h3 ${t(`step${i + 1}`, ru, uz)} class="text-[clamp(1.6rem,3.4cqw,2.8rem)] font-bold leading-tight"></h3>
            <p ${t(`stepText${i + 1}`, bRu, bUz)} class="mt-3 max-w-[30rem] text-[17px] leading-relaxed"></p>
          </div>
        </div>
        <img ${t(`stepImg${i + 1}`, `/builtin/${img}.svg`, `/builtin/${img}.svg`)} src="/builtin/${img}.svg" alt="" class="h-56 w-full object-cover md:h-full">
      </div>
    </li>`,
    ).join('')}
  </ol>
</section>`,
);

/* ---------------- Ink text ---------------- */

const ink = preset(
  'ink',
  USTA,
  { ru: 'Текст заполняется', uz: 'Matn to‘lib boradi' },
  'custom',
  'Один крупный абзац о компании. Сначала он бледный, а при прокрутке строки по очереди наливаются цветом, как чернила.',
  (t) => `
<section data-scene="ink" class="bg-white ${PAD} py-28 text-gray-900 md:py-40">
  <div class="mx-auto max-w-[66rem]">
    <p ${t('text', 'Мы не держим склад и не гонимся за количеством. Берём столько заказов, сколько мастера успевают сделать хорошо. Поэтому каждая вещь приходит к вам с именем человека, который её сделал.', 'Biz ombor saqlamaymiz va songa quvmaymiz. Ustalar yaxshi bajara oladigancha buyurtma olamiz. Shuning uchun har bir buyum uni yasagan inson ismi bilan keladi.')} data-el="text" class="text-[clamp(1.55rem,4cqw,3.3rem)] font-bold leading-[1.28]"></p>
    <p ${t('sign', 'Мастерская, Риштан', 'Ustaxona, Rishton')} class="mt-10 text-[17px] text-orange-600"></p>
  </div>
</section>`,
);

/* ---------------- FAQ ---------------- */

const QA = [
  ['Сколько ждать заказ?', 'Buyurtmani qancha kutaman?', 'Готовые вещи отправляем в течение двух дней. На заказ делаем около трёх недель.', 'Tayyor buyumlarni ikki kunda yuboramiz. Buyurtma asosida taxminan uch hafta.'],
  ['Можно ли в посудомойку?', 'Idish yuvish mashinasiga bo‘ladimi?', 'Да, на бережном режиме до 50 °C. Вещи с золотой росписью мойте руками.', 'Ha, 50 °C gacha yumshoq rejimda. Zarhal naqshli buyumlarni qo‘lda yuving.'],
  ['Доставляете по областям?', 'Viloyatlarga yetkazasizmi?', 'Доставляем по всему Узбекистану. Стоимость покажем до оплаты.', 'Butun O‘zbekiston bo‘ylab yetkazamiz. Narxini to‘lovdan oldin ko‘rsatamiz.'],
  ['Что, если вещь разбилась?', 'Buyum singan bo‘lsa-chi?', 'Пришлите фото в день получения. Сделаем новую или вернём деньги.', 'Olgan kuni suratini yuboring. Yangisini yasaymiz yoki pulni qaytaramiz.'],
];

const faq = preset(
  'faq',
  USTA,
  { ru: 'Вопросы и ответы', uz: 'Savol va javoblar' },
  'features',
  'Список частых вопросов. Ответ плавно раскрывается по нажатию, плюс поворачивается в крестик. Работает без JavaScript.',
  (t) => `
<section class="bg-white ${PAD} py-20 text-gray-900 md:py-28">
  <div class="mx-auto grid max-w-[70rem] gap-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-16">
    <h2 data-reveal ${t('title', 'Частые вопросы', 'Ko‘p so‘raladigan savollar')} class="${TITLE}"></h2>
    <div class="border-t border-black/15">
      ${QA.map(
        ([qRu, qUz, aRu, aUz], i) => `
      <details data-reveal class="group border-b border-black/15"${i === 0 ? ' open' : ''}>
        <summary class="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[19px] font-bold">
          <span ${t(`q${i + 1}`, qRu, qUz)}></span>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="shrink-0 text-orange-600 transition-transform duration-300 group-open:rotate-45"><path d="M12 5v14M5 12h14"></path></svg>
        </summary>
        <p ${t(`a${i + 1}`, aRu, aUz)} class="max-w-[38rem] pb-6 text-[17px] leading-relaxed"></p>
      </details>`,
      ).join('')}
    </div>
  </div>
</section>`,
);

/* ---------------- Logo marquee ---------------- */

const CLIENTS = ['Navoi Build', 'Zarafshon Textile', 'Chorsu Market', 'Oltin Vodiy', 'Buxoro Gilam', 'Anhor Media', 'Sirdaryo Agro', 'Registon Tour'];

const marquee = preset(
  'logo-marquee',
  '21st.dev',
  { ru: 'Бегущая строка клиентов', uz: 'Mijozlar yuguruvchi qatori' },
  'custom',
  'Бесконечная строка с названиями клиентов. Края растворяются, при наведении движение замедляется.',
  (t) => {
    const row = CLIENTS.map((c, i) => `<span ${t(`client${i + 1}`, c, c)} class="whitespace-nowrap text-[22px] font-extrabold tracking-tight opacity-70"></span>`).join('');
    const half = `<div class="flex shrink-0 items-center gap-14 pr-14">${row}${row}</div>`;
    return `
<section data-scene="marquee" class="bg-white py-12 text-gray-900">
  <p ${t('title', 'С нами работают', 'Biz bilan ishlaydi')} class="px-6 text-center text-[15px] opacity-70"></p>
  <div class="mt-7 overflow-hidden [-webkit-mask-image:linear-gradient(to_right,transparent,#000_18%,#000_82%,transparent)] [mask-image:linear-gradient(to_right,transparent,#000_18%,#000_82%,transparent)]">
    <div data-marquee class="flex w-max">${half}${half}</div>
  </div>
  <p class="mt-6 px-6 text-center text-[13px] opacity-80">Logo Marquee: <a href="https://21st.dev/@grootstudio/components/logo-marquee" target="_blank" rel="noopener" class="underline">grootstudio, 21st.dev</a></p>
</section>`;
  },
  'https://21st.dev/@grootstudio/components/logo-marquee',
);

export const PRESET_BLOCKS: CustomBlock[] = [expand, stack, ink, faq, marquee];
