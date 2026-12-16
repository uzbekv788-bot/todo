'use client';

import { useState, type ReactNode } from 'react';
import { ai, compressImage } from '@/lib/client';
import { SECTION_CATALOG, uid } from '@/lib/defaults';
import { arrayMove, getIn } from '@/lib/path';
import { useStore } from '@/lib/store';
import type { ResumeData } from '@/lib/types';
import { toast } from '../ui/Toast';
import { AiText } from './AiText';
import { useReview } from './Review';
import { SectionsManager } from './SectionsManager';
import { SortableList } from './Sortable';

/* ---------- биндинги полей ---------- */

function useVal<T = string>(path: string): T {
  return useStore((s) => getIn(s.current?.doc, path) as T);
}

export function Text({ path, label, placeholder, type = 'text', testId }: { path: string; label: string; placeholder?: string; type?: string; testId?: string }) {
  const v = useVal<string>(path) ?? '';
  const setField = useStore((s) => s.setField);
  return (
    <div className="field">
      <label className="label">{label}</label>
      <input className="input" type={type} value={v} placeholder={placeholder} onChange={(e) => setField(path, e.target.value)} data-testid={testId ?? `in-${path}`} />
    </div>
  );
}

export function Area({ path, label, placeholder, rows = 4, ai: aiKind, context }: { path: string; label: string; placeholder?: string; rows?: number; ai?: string; context?: string }) {
  const v = useVal<string>(path) ?? '';
  const setField = useStore((s) => s.setField);
  return (
    <div className="field">
      <label className="label">{label}</label>
      <textarea className="textarea" rows={rows} value={v} placeholder={placeholder} onChange={(e) => setField(path, e.target.value)} data-testid={`in-${path}`} />
      {aiKind && <AiText path={path} value={v} kind={aiKind} context={context} />}
    </div>
  );
}

type ListKey = 'experience' | 'education' | 'courses' | 'certificates' | 'skills' | 'languages' | 'projects' | 'references';

function useList<K extends ListKey>(key: K) {
  const items = useStore((s) => s.current?.doc.data[key]) as ResumeData[K];
  const updateDoc = useStore((s) => s.updateDoc);
  return {
    items: items ?? [],
    add: (item: ResumeData[K][number]) => updateDoc((d) => void (d.data[key] as unknown[]).push(item)),
    remove: (i: number) => updateDoc((d) => void (d.data[key] as unknown[]).splice(i, 1)),
    move: (from: number, to: number) => updateDoc((d) => void ((d.data[key] as unknown[]) = arrayMove(d.data[key] as unknown[], from, to))),
  };
}

function ItemCard({ title, sub, handle, onRemove, children, defaultOpen }: { title: string; sub?: string; handle: ReactNode; onRemove: () => void; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="item-card" data-testid="item-card">
      <div className="item-card-h" onClick={() => setOpen((v) => !v)}>
        {handle}
        <span className="t">
          {title || <span className="muted">Без названия</span>}
          {sub && <small>{sub}</small>}
        </span>
        <button
          type="button"
          className="btn ghost sm icon danger"
          aria-label="Удалить"
          data-testid="item-remove"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          ✕
        </button>
        <span className="muted" style={{ width: 14, textAlign: 'center' }}>
          {open ? '▴' : '▾'}
        </span>
      </div>
      {open && <div className="item-card-b">{children}</div>}
    </div>
  );
}

/* ---------- шаги ---------- */

export const STEPS = [
  { id: 'personal', label: 'Личное' },
  { id: 'goal', label: 'Цель' },
  { id: 'experience', label: 'Опыт' },
  { id: 'education', label: 'Образование' },
  { id: 'courses', label: 'Курсы' },
  { id: 'skills', label: 'Навыки' },
  { id: 'projects', label: 'Проекты' },
  { id: 'references', label: 'Рекомендации' },
  { id: 'sections', label: 'Разделы' },
] as const;
export type StepId = (typeof STEPS)[number]['id'];

function Personal() {
  const photo = useVal<string | undefined>('data.basics.photo');
  const socials = useStore((s) => s.current?.doc.data.basics.socials ?? []);
  const updateDoc = useStore((s) => s.updateDoc);
  const setField = useStore((s) => s.setField);
  return (
    <>
      <div className="photo-pick">
        <div className="ph" style={photo ? { backgroundImage: `url(${photo})`, borderStyle: 'solid' } : undefined}>{!photo && 'Фото'}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label className="btn sm">
            {photo ? 'Заменить фото' : 'Загрузить фото'}
            <input
              type="file"
              accept="image/*"
              hidden
              data-testid="photo-input"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setField('data.basics.photo', await compressImage(f));
                } catch (err) {
                  toast((err as Error).message, true);
                }
              }}
            />
          </label>
          {photo && (
            <button className="btn ghost sm danger" onClick={() => setField('data.basics.photo', undefined)}>
              Убрать
            </button>
          )}
        </div>
      </div>
      <Text path="data.basics.fullName" label="Имя и фамилия" placeholder="Анна Соколова" />
      <div className="grid2">
        <Text path="data.basics.city" label="Город" placeholder="Москва" />
        <Text path="data.basics.phone" label="Телефон" placeholder="+7 900 000-00-00" type="tel" />
        <Text path="data.basics.email" label="E-mail" placeholder="name@mail.ru" type="email" />
        <Text path="data.basics.website" label="Сайт" placeholder="example.com" />
      </div>
      <label className="label">Соцсети и ссылки</label>
      {socials.map((s, i) => (
        <div className="row" key={s.id} style={{ marginBottom: 6 }}>
          <input className="input" style={{ flex: '0 0 32%' }} value={s.label} placeholder="GitHub" onChange={(e) => setField(`data.basics.socials.${i}.label`, e.target.value)} />
          <input className="input" value={s.url} placeholder="github.com/name" onChange={(e) => setField(`data.basics.socials.${i}.url`, e.target.value)} />
          <button className="btn ghost icon danger" style={{ flex: 'none' }} aria-label="Удалить ссылку" onClick={() => updateDoc((d) => void d.data.basics.socials.splice(i, 1))}>
            ✕
          </button>
        </div>
      ))}
      <button className="btn sm" onClick={() => updateDoc((d) => void d.data.basics.socials.push({ id: uid('s'), label: '', url: '' }))}>
        + Ссылка
      </button>
    </>
  );
}

function Goal() {
  const [busy, setBusy] = useState(false);
  const show = useReview((s) => s.show);
  return (
    <>
      <Text path="data.basics.title" label="Желаемая должность" placeholder="Frontend-разработчик" testId="in-title" />
      <Area path="data.basics.summary" label="Профессиональное описание" rows={6} ai="summary" placeholder="2–4 предложения: кто вы, опыт, ключевые навыки, сильный результат." />
      <button
        className="btn sm"
        disabled={busy}
        data-testid="ai-summary"
        onClick={async () => {
          setBusy(true);
          try {
            const doc = useStore.getState().current!.doc;
            const r = await ai<{ text: string }>('summary', { doc, vacancy: useStore.getState().current?.vacancy?.text });
            show('Профиль из ваших данных', [{ path: 'data.basics.summary', before: doc.data.basics.summary, after: r.result.text }], r.warnings, r);
          } catch (e) {
            toast(`AI: ${(e as Error).message}`, true);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Генерация…' : '✦ Сгенерировать профиль из опыта'}
      </button>
    </>
  );
}

function Dates({ base, current }: { base: string; current?: boolean }) {
  const setField = useStore((s) => s.setField);
  const cur = useVal<boolean>(`${base}.current`);
  return (
    <>
      <div className="grid2">
        <Text path={`${base}.start`} label="Начало" placeholder="2021-09" />
        {!(current && cur) && <Text path={`${base}.end`} label="Окончание" placeholder="2023-06" />}
      </div>
      {current && (
        <label className="check" style={{ marginBottom: 12 }}>
          <input type="checkbox" checked={!!cur} onChange={(e) => setField(`${base}.current`, e.target.checked)} /> По настоящее время
        </label>
      )}
    </>
  );
}

function Experience() {
  const { items, add, remove, move } = useList('experience');
  const updateDoc = useStore((s) => s.updateDoc);
  const setField = useStore((s) => s.setField);
  const show = useReview((s) => s.show);
  const [busy, setBusy] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  return (
    <>
      <SortableList
        items={items}
        onMove={move}
        render={(e, i, handle) => {
          const base = `data.experience.${i}`;
          return (
            <ItemCard title={e.position} sub={e.company} handle={handle} onRemove={() => remove(i)} defaultOpen={fresh === e.id}>
              <div className="grid2">
                <Text path={`${base}.position`} label="Должность" />
                <Text path={`${base}.company`} label="Компания" />
              </div>
              <Text path={`${base}.city`} label="Город" />
              <Dates base={base} current />
              <Area path={`${base}.description`} label="Обязанности / контекст" rows={3} ai="description" context={`${e.position}, ${e.company}`} />
              <label className="label">Достижения</label>
              {e.achievements.map((a, j) => (
                <div key={j}>
                  <div className="ach-row">
                    <textarea className="textarea" rows={2} value={a} onChange={(ev) => setField(`${base}.achievements.${j}`, ev.target.value)} data-testid={`in-${base}.achievements.${j}`} />
                    <button className="btn ghost sm icon danger" aria-label="Удалить достижение" onClick={() => updateDoc((d) => void d.data.experience[i].achievements.splice(j, 1))}>
                      ✕
                    </button>
                  </div>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button className="btn sm" onClick={() => updateDoc((d) => void d.data.experience[i].achievements.push(''))}>
                  + Достижение
                </button>
                <button
                  className="btn sm"
                  disabled={busy === e.id}
                  onClick={async () => {
                    setBusy(e.id);
                    try {
                      const r = await ai<{ achievements: string[] }>('bullets', {
                        position: e.position,
                        company: e.company,
                        description: e.description,
                        existing: e.achievements,
                      });
                      const before = e.achievements.filter(Boolean).join('\n');
                      show('Формулировки достижений', [{ path: `${base}.achievements`, before, after: r.result.achievements.join('\n'), label: `${e.position || 'Опыт'} · достижения` }], r.warnings, r);
                    } catch (err) {
                      toast(`AI: ${(err as Error).message}`, true);
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  {busy === e.id ? '…' : '✦ Сформулировать достижения'}
                </button>
              </div>
              <p className="muted" style={{ fontSize: 11.5, marginBottom: 0 }}>
                AI не добавляет цифр от себя — вместо них ставит [X%]. Замените на реальные значения.
              </p>
            </ItemCard>
          );
        }}
      />
      <button
        className="btn sm"
        data-testid="add-experience"
        onClick={() => {
          const id = uid('e');
          setFresh(id);
          add({ id, position: '', company: '', city: '', start: '', end: '', current: false, description: '', achievements: [] });
        }}
      >
        + Место работы
      </button>
    </>
  );
}

function Education() {
  const { items, add, remove, move } = useList('education');
  const [fresh, setFresh] = useState<string | null>(null);
  return (
    <>
      <SortableList
        items={items}
        onMove={move}
        render={(e, i, handle) => {
          const base = `data.education.${i}`;
          return (
            <ItemCard title={e.institution} sub={e.degree} handle={handle} onRemove={() => remove(i)} defaultOpen={fresh === e.id}>
              <Text path={`${base}.institution`} label="Учебное заведение" />
              <div className="grid2">
                <Text path={`${base}.degree`} label="Степень" placeholder="Бакалавр" />
                <Text path={`${base}.field`} label="Специальность" />
              </div>
              <Dates base={base} />
              <Area path={`${base}.description`} label="Дополнительно" rows={2} />
            </ItemCard>
          );
        }}
      />
      <button
        className="btn sm"
        onClick={() => {
          const id = uid('ed');
          setFresh(id);
          add({ id, institution: '', degree: '', field: '', start: '', end: '', description: '' });
        }}
      >
        + Образование
      </button>
    </>
  );
}

function Courses() {
  const c = useList('courses');
  const ce = useList('certificates');
  return (
    <>
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        Курсы
      </div>
      <SortableList
        items={c.items}
        onMove={c.move}
        render={(x, i, handle) => (
          <ItemCard title={x.name} sub={x.provider} handle={handle} onRemove={() => c.remove(i)} defaultOpen={!x.name}>
            <Text path={`data.courses.${i}.name`} label="Курс" />
            <div className="grid2">
              <Text path={`data.courses.${i}.provider`} label="Организатор" />
              <Text path={`data.courses.${i}.year`} label="Год" />
            </div>
          </ItemCard>
        )}
      />
      <button className="btn sm" onClick={() => c.add({ id: uid('c'), name: '', provider: '', year: '' })}>
        + Курс
      </button>
      <div className="hr" />
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        Сертификаты
      </div>
      <SortableList
        items={ce.items}
        onMove={ce.move}
        render={(x, i, handle) => (
          <ItemCard title={x.name} sub={x.issuer} handle={handle} onRemove={() => ce.remove(i)} defaultOpen={!x.name}>
            <Text path={`data.certificates.${i}.name`} label="Сертификат" />
            <div className="grid2">
              <Text path={`data.certificates.${i}.issuer`} label="Кем выдан" />
              <Text path={`data.certificates.${i}.year`} label="Год" />
            </div>
            <Text path={`data.certificates.${i}.url`} label="Ссылка для проверки" />
          </ItemCard>
        )}
      />
      <button className="btn sm" onClick={() => ce.add({ id: uid('ce'), name: '', issuer: '', year: '', url: '' })}>
        + Сертификат
      </button>
    </>
  );
}

function Skills() {
  const s = useList('skills');
  const l = useList('languages');
  const setField = useStore((st) => st.setField);
  const [draft, setDraft] = useState('');
  const addSkills = () => {
    const names = draft.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    const lastGroup = s.items[s.items.length - 1]?.group ?? '';
    names.forEach((name) => s.add({ id: uid('sk'), name, level: 4, group: lastGroup }));
    setDraft('');
  };
  return (
    <>
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        Навыки
      </div>
      <SortableList
        items={s.items}
        onMove={s.move}
        render={(x, i, handle) => (
          <div className="sec-row">
            {handle}
            <input className="input" style={{ flex: 1.3 }} value={x.name} onChange={(e) => setField(`data.skills.${i}.name`, e.target.value)} aria-label="Навык" />
            <input className="input" style={{ flex: 1 }} value={x.group} placeholder="Группа" onChange={(e) => setField(`data.skills.${i}.group`, e.target.value)} aria-label="Группа" />
            <select className="select" style={{ width: 62, flex: 'none' }} value={x.level} onChange={(e) => setField(`data.skills.${i}.level`, Number(e.target.value))} aria-label="Уровень">
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n || '—'}
                </option>
              ))}
            </select>
            <button className="btn ghost sm icon danger" aria-label="Удалить навык" onClick={() => s.remove(i)}>
              ✕
            </button>
          </div>
        )}
      />
      <div className="row" style={{ marginTop: 8 }}>
        <input
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addSkills()}
          placeholder="Через запятую: Figma, SQL, Scrum"
          data-testid="skill-draft"
        />
        <button className="btn" style={{ flex: 'none' }} onClick={addSkills} data-testid="skill-add">
          Добавить
        </button>
      </div>
      <p className="muted" style={{ fontSize: 11.5 }}>
        Уровень 1–5 отображается точками или шкалой в шаблонах «Корпоративный» и «Креативный».
      </p>
      <div className="hr" />
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        Языки
      </div>
      <SortableList
        items={l.items}
        onMove={l.move}
        render={(x, i, handle) => (
          <div className="sec-row">
            {handle}
            <input className="input" value={x.name} placeholder="Английский" onChange={(e) => setField(`data.languages.${i}.name`, e.target.value)} aria-label="Язык" />
            <input className="input" value={x.level} placeholder="B2" onChange={(e) => setField(`data.languages.${i}.level`, e.target.value)} aria-label="Уровень" />
            <button className="btn ghost sm icon danger" aria-label="Удалить язык" onClick={() => l.remove(i)}>
              ✕
            </button>
          </div>
        )}
      />
      <button className="btn sm" onClick={() => l.add({ id: uid('l'), name: '', level: '' })}>
        + Язык
      </button>
    </>
  );
}

function Projects() {
  const { items, add, remove, move } = useList('projects');
  const setField = useStore((s) => s.setField);
  return (
    <>
      <SortableList
        items={items}
        onMove={move}
        render={(p, i, handle) => {
          const base = `data.projects.${i}`;
          return (
            <ItemCard title={p.name} sub={p.role} handle={handle} onRemove={() => remove(i)} defaultOpen={!p.name}>
              <div className="grid2">
                <Text path={`${base}.name`} label="Название" />
                <Text path={`${base}.role`} label="Роль" />
              </div>
              <Area path={`${base}.description`} label="Описание" rows={3} ai="project" />
              <Text path={`${base}.url`} label="Ссылка" />
              <div className="field">
                <label className="label">Теги (через запятую)</label>
                <input className="input" defaultValue={p.tags.join(', ')} onBlur={(e) => setField(`${base}.tags`, e.target.value.split(',').map((t) => t.trim()).filter(Boolean))} />
              </div>
              <div className="field">
                <label className="label">Обложка для портфолио</label>
                <div className="row" style={{ alignItems: 'center' }}>
                  {p.image && <div className="photo-pick" style={{ margin: 0, flex: 'none' }}><div className="ph" style={{ backgroundImage: `url(${p.image})`, width: 56, height: 40 }} /></div>}
                  <label className="btn sm" style={{ flex: 'none' }}>
                    {p.image ? 'Заменить' : 'Загрузить'}
                    <input type="file" accept="image/*" hidden onChange={async (e) => e.target.files?.[0] && setField(`${base}.image`, await compressImage(e.target.files[0], 1200))} />
                  </label>
                  {p.image && (
                    <button className="btn ghost sm danger" style={{ flex: 'none' }} onClick={() => setField(`${base}.image`, undefined)}>
                      Убрать
                    </button>
                  )}
                </div>
              </div>
            </ItemCard>
          );
        }}
      />
      <button className="btn sm" onClick={() => add({ id: uid('p'), name: '', role: '', description: '', url: '', tags: [] })}>
        + Проект
      </button>
    </>
  );
}

function References() {
  const { items, add, remove, move } = useList('references');
  return (
    <>
      <SortableList
        items={items}
        onMove={move}
        render={(r, i, handle) => (
          <ItemCard title={r.name} sub={r.company} handle={handle} onRemove={() => remove(i)} defaultOpen={!r.name}>
            <Text path={`data.references.${i}.name`} label="Имя" />
            <div className="grid2">
              <Text path={`data.references.${i}.position`} label="Должность" />
              <Text path={`data.references.${i}.company`} label="Компания" />
            </div>
            <Text path={`data.references.${i}.contact`} label="Контакт" />
          </ItemCard>
        )}
      />
      <button className="btn sm" onClick={() => add({ id: uid('r'), name: '', position: '', company: '', contact: '' })}>
        + Рекомендация
      </button>
      <p className="muted" style={{ fontSize: 12 }}>
        Указывайте контакты только с согласия рекомендателя. Раздел можно скрыть на шаге «Разделы».
      </p>
    </>
  );
}

const STEP_VIEW: Record<StepId, () => ReactNode> = {
  personal: Personal,
  goal: Goal,
  experience: Experience,
  education: Education,
  courses: Courses,
  skills: Skills,
  projects: Projects,
  references: References,
  sections: SectionsManager,
};

const STEP_HINT: Record<StepId, string> = {
  personal: 'Фото, контакты и ссылки',
  goal: 'Должность и профиль',
  experience: 'Обязанности и достижения',
  education: 'Вузы и степени',
  courses: 'Курсы и сертификаты',
  skills: 'Навыки и языки',
  projects: 'Кейсы и пет-проекты',
  references: 'Кто может рекомендовать',
  sections: 'Порядок, видимость, свои разделы',
};

export function StepForm({ step, onStep }: { step: StepId; onStep: (s: StepId) => void }) {
  const View = STEP_VIEW[step];
  const i = STEPS.findIndex((s) => s.id === step);
  const doc = useStore((s) => s.current?.doc);
  const done = (id: StepId) => {
    if (!doc) return false;
    const d = doc.data;
    switch (id) {
      case 'personal':
        return !!(d.basics.fullName && (d.basics.email || d.basics.phone));
      case 'goal':
        return !!(d.basics.title && d.basics.summary);
      case 'courses':
        return d.courses.length + d.certificates.length > 0;
      case 'skills':
        return d.skills.length > 0;
      case 'sections':
        return false;
      default:
        return (d[id] as unknown[]).length > 0;
    }
  };
  return (
    <>
      <nav className="steps" aria-label="Шаги">
        {STEPS.map((s, k) => (
          <button key={s.id} aria-current={s.id === step ? 'step' : undefined} className={done(s.id) ? 'done' : ''} onClick={() => onStep(s.id)} data-testid={`step-${s.id}`}>
            <span>{done(s.id) ? '✓' : String(k + 1).padStart(2, '0')}</span>
            {s.label}
          </button>
        ))}
      </nav>
      <div className="pane-scroll">
        <div className="step-h">
          <h2>{STEPS[i].label}</h2>
          <span className="muted" style={{ fontSize: 12 }}>
            {STEP_HINT[step]}
          </span>
        </div>
        <View />
        <div className="step-nav">
          <button className="btn sm" disabled={i === 0} onClick={() => onStep(STEPS[i - 1].id)}>
            ← Назад
          </button>
          <button className="btn sm primary" disabled={i === STEPS.length - 1} onClick={() => onStep(STEPS[i + 1].id)} data-testid="step-next">
            Далее →
          </button>
        </div>
      </div>
    </>
  );
}

export { SECTION_CATALOG };
