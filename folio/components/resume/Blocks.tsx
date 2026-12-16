'use client';

import type { ReactNode } from 'react';
import { formatRange, sectionHasContent } from '@/lib/defaults';
import { TEMPLATES, columnOf } from '@/lib/templates';
import type { ResumeDoc, SectionConfig, SectionType } from '@/lib/types';
import { Field } from './Field';
import { useResumeCtx } from './context';

export interface Block {
  key: string;
  section: SectionConfig;
  sectionIndex: number;
  index: number; // -1 — раздел целиком
  first: boolean;
}

const ATOMIC: SectionType[] = ['summary', 'skills', 'languages'];

export function buildBlocks(doc: ResumeDoc): { main: Block[]; side: Block[] } {
  const out = { main: [] as Block[], side: [] as Block[] };
  doc.sections.forEach((s, sectionIndex) => {
    if (!s.visible || !sectionHasContent(doc, s)) return;
    const col = columnOf(doc.design.template, s.type);
    if (ATOMIC.includes(s.type)) {
      out[col].push({ key: s.id, section: s, sectionIndex, index: -1, first: true });
      return;
    }
    const items = s.type === 'custom' ? doc.data.custom[s.id] ?? [] : ((doc.data as unknown as Record<string, { id: string }[]>)[s.type] ?? []);
    items.forEach((it, i) => {
      out[col].push({ key: `${s.id}:${it.id}`, section: s, sectionIndex, index: i, first: i === 0 });
    });
  });
  return out;
}

export function BlockView({ block }: { block: Block }) {
  const { section, first, sectionIndex } = block;
  return (
    <div className={`blk blk-${section.type}${first ? ' blk-first' : ''}`} data-blk={block.key} data-section={section.id}>
      {first && (
        <h2 className="sec-title">
          <Field root path={`sections.${sectionIndex}.title`} placeholder="Название раздела" />
        </h2>
      )}
      <div className="blk-body">
        <SectionItem block={block} />
      </div>
    </div>
  );
}

function SectionItem({ block }: { block: Block }) {
  const { doc } = useResumeCtx();
  const { section, index: i } = block;
  const d = doc.data;
  const loc = doc.locale;
  switch (section.type) {
    case 'summary':
      return <Field as="p" path="basics.summary" className="summary" multiline placeholder="Профиль" />;
    case 'experience': {
      const e = d.experience[i];
      const p = `experience.${i}`;
      return (
        <article className="item exp">
          <div className="item-head">
            <Field as="h3" path={`${p}.position`} className="item-title" always placeholder="Должность" />
            <span className="item-date">{formatRange(e.start, e.end, e.current, loc)}</span>
          </div>
          <div className="item-sub">
            <Field path={`${p}.company`} className="item-org" placeholder="Компания" />
            {e.city && <span className="dot-sep" />}
            <Field path={`${p}.city`} className="item-city" placeholder="Город" />
          </div>
          <Field as="p" path={`${p}.description`} className="item-desc" multiline placeholder="Описание" />
          {e.achievements.some((a) => a.trim()) && (
            <ul className="ach">
              {e.achievements.map((a, j) =>
                a.trim() ? (
                  <li key={j}>
                    <Field path={`${p}.achievements.${j}`} multiline placeholder="Достижение" />
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </article>
      );
    }
    case 'education': {
      const e = d.education[i];
      const p = `education.${i}`;
      return (
        <article className="item edu">
          <div className="item-head">
            <Field as="h3" path={`${p}.institution`} className="item-title" always placeholder="Учебное заведение" />
            <span className="item-date">{formatRange(e.start, e.end, false, loc)}</span>
          </div>
          <div className="item-sub">
            <Field path={`${p}.degree`} placeholder="Степень" />
            {e.degree && e.field && <span className="comma">, </span>}
            <Field path={`${p}.field`} placeholder="Специальность" />
          </div>
          <Field as="p" path={`${p}.description`} className="item-desc" multiline />
        </article>
      );
    }
    case 'courses': {
      const p = `courses.${i}`;
      return (
        <article className="item row-item">
          <div className="item-head">
            <Field as="h3" path={`${p}.name`} className="item-title" always placeholder="Курс" />
            <Field path={`${p}.year`} className="item-date" />
          </div>
          <Field path={`${p}.provider`} className="item-sub" />
        </article>
      );
    }
    case 'certificates': {
      const p = `certificates.${i}`;
      return (
        <article className="item row-item">
          <div className="item-head">
            <Field as="h3" path={`${p}.name`} className="item-title" always placeholder="Сертификат" />
            <Field path={`${p}.year`} className="item-date" />
          </div>
          <Field path={`${p}.issuer`} className="item-sub" />
        </article>
      );
    }
    case 'projects': {
      const pr = d.projects[i];
      const p = `projects.${i}`;
      return (
        <article className="item prj">
          <div className="item-head">
            <Field as="h3" path={`${p}.name`} className="item-title" always placeholder="Проект" />
            <Field path={`${p}.role`} className="item-date" />
          </div>
          <Field as="p" path={`${p}.description`} className="item-desc" multiline />
          {(pr.tags.length > 0 || pr.url) && (
            <div className="item-foot">
              {pr.tags.length > 0 && (
                <span className="ptags">
                  {pr.tags.map((t, j) => (
                    <span className="ptag" key={j}>
                      <Field path={`${p}.tags.${j}`} />
                    </span>
                  ))}
                </span>
              )}
              <Field path={`${p}.url`} className="item-url" />
            </div>
          )}
        </article>
      );
    }
    case 'references': {
      const p = `references.${i}`;
      return (
        <article className="item ref">
          <Field as="h3" path={`${p}.name`} className="item-title" always placeholder="Имя" />
          <div className="item-sub">
            <Field path={`${p}.position`} />
            {d.references[i].company && <span className="comma">, </span>}
            <Field path={`${p}.company`} />
          </div>
          <Field path={`${p}.contact`} className="item-url" />
        </article>
      );
    }
    case 'custom': {
      const p = `custom.${section.id}.${i}`;
      return (
        <article className="item">
          <div className="item-head">
            <Field as="h3" path={`${p}.title`} className="item-title" always placeholder="Заголовок" />
            <Field path={`${p}.subtitle`} className="item-date" />
          </div>
          <Field as="p" path={`${p}.description`} className="item-desc" multiline />
        </article>
      );
    }
    case 'skills':
      return <Skills />;
    case 'languages':
      return (
        <ul className="langs">
          {d.languages.map((l, j) => (
            <li key={l.id}>
              <Field path={`languages.${j}.name`} className="lang-name" always placeholder="Язык" />
              <Field path={`languages.${j}.level`} className="lang-level" />
            </li>
          ))}
        </ul>
      );
  }
}

function Skills() {
  const { doc } = useResumeCtx();
  const style = TEMPLATES[doc.design.template].skillsStyle;
  const skills = doc.data.skills.map((s, i) => ({ ...s, i }));
  const groups: [string, typeof skills][] = [];
  for (const s of skills) {
    const g = s.group?.trim() || '';
    const found = groups.find((x) => x[0] === g);
    if (found) found[1].push(s);
    else groups.push([g, [s]]);
  }
  const name = (i: number) => <Field path={`skills.${i}.name`} className="skill-name" always placeholder="Навык" />;

  if (style === 'inline') {
    return (
      <div className="skills-inline">
        {groups.map(([g, list]) => (
          <p key={g}>
            {g && <span className="sk-group">{g}: </span>}
            {list.map((s, k) => (
              <span key={s.id}>
                {name(s.i)}
                {k < list.length - 1 ? ', ' : ''}
              </span>
            ))}
          </p>
        ))}
      </div>
    );
  }
  if (style === 'tags') {
    return (
      <div className="skills-tags">
        {groups.map(([g, list]) => (
          <div key={g} className="sk-grp">
            {g && <div className="sk-group">{g}</div>}
            <div className="tags">
              {list.map((s) => (
                <span key={s.id} className="tag">
                  {name(s.i)}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={style === 'bars' ? 'skills-bars' : 'skills-dots'}>
      {groups.map(([g, list]) => (
        <div key={g} className="sk-grp">
          {g && <div className="sk-group">{g}</div>}
          <ul>
            {list.map((s) => (
              <li key={s.id}>
                {name(s.i)}
                <Level value={s.level} style={style} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Level({ value, style }: { value: number; style: string }): ReactNode {
  const v = Math.max(0, Math.min(5, value || 0));
  if (!v) return null;
  if (style === 'bars')
    return (
      <span className="bar" aria-label={`${v} из 5`}>
        <span style={{ width: `${v * 20}%` }} />
      </span>
    );
  return (
    <span className="dots" aria-label={`${v} из 5`}>
      {[1, 2, 3, 4, 5].map((k) => (
        <i key={k} className={k <= v ? 'on' : ''} />
      ))}
    </span>
  );
}
