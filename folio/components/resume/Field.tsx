'use client';

import { createElement, useRef, useState, type KeyboardEvent } from 'react';
import { getIn } from '@/lib/path';
import { highlightHtml } from '@/lib/highlight';
import { useResumeCtx } from './context';

interface Props {
  path: string; // относительно doc.data
  as?: string;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
  /** рендерить даже если пусто (в режиме редактирования — с плейсхолдером) */
  always?: boolean;
  prefix?: string;
  /** путь задан от корня документа (иначе — от doc.data) */
  root?: boolean;
}

export function Field({ path, as = 'span', className, placeholder, multiline, always, prefix, root }: Props) {
  const { doc, editable, terms, onEdit } = useResumeCtx();
  const raw = getIn(root ? doc : doc.data, path);
  const fullPath = root ? path : `data.${path}`;
  const value = typeof raw === 'string' ? raw : raw == null ? '' : String(raw);
  const [frozen, setFrozen] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  if (!value.trim() && !(always && editable) && frozen === null) return null;

  const html = frozen ?? highlightHtml(value, terms);
  const cls = ['f', multiline ? 'f-ml' : '', className ?? ''].filter(Boolean).join(' ');

  const el = createElement(as, {
    ref,
    className: cls,
    'data-path': fullPath,
    'data-ph': placeholder,
    dangerouslySetInnerHTML: { __html: html },
    ...(editable
      ? {
          contentEditable: 'plaintext-only',
          suppressContentEditableWarning: true,
          spellCheck: true,
          role: 'textbox',
          'aria-label': placeholder ?? fullPath,
          tabIndex: 0,
          onFocus: () => setFrozen(highlightHtml(value, [])),
          onBlur: (e: React.FocusEvent<HTMLElement>) => {
            const t = (e.currentTarget.innerText ?? '').replace(/ /g, ' ');
            const clean = multiline ? t.replace(/\n$/, '') : t.replace(/\n/g, ' ').trim();
            if (clean !== value) onEdit?.(fullPath, clean);
            setFrozen(null);
          },
          onInput: (e: React.FormEvent<HTMLElement>) => {
            const t = (e.currentTarget.innerText ?? '').replace(/ /g, ' ');
            onEdit?.(fullPath, multiline ? t.replace(/\n$/, '') : t.replace(/\n/g, ' '));
          },
          onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
            if (e.key === 'Enter' && !multiline) {
              e.preventDefault();
              (e.currentTarget as HTMLElement).blur();
            }
            if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur();
          },
        }
      : {}),
  });
  if (prefix && value) {
    return (
      <>
        <span className="f-prefix">{prefix}</span>
        {el}
      </>
    );
  }
  return el;
}
