'use client';
import { createElement, type KeyboardEvent } from 'react';
import type { Block } from '@/lib/types';
import { editedText } from '@/lib/customBlock';
import { getPath } from '@/lib/utils';
import { useRender } from './context';

export function textOf(b: Block, lang: 'ru' | 'uz', path: string): string {
  const v = getPath(b.content[lang], path);
  return typeof v === 'string' ? v : '';
}

interface Props {
  b: Block;
  path: string;
  as?: string;
  className?: string;
  multiline?: boolean;
  /** Render even when empty in edit mode (otherwise only when the block is selected). */
  always?: boolean;
  href?: string;
}

/**
 * Localised text node. Edit mode: inline-editable (contentEditable) with RU placeholder when UZ is empty.
 * Static mode: carries data-i18n so the exported app.js can switch languages.
 */
export function Txt({ b, path, as = 'span', className, multiline, always, href }: Props) {
  const ctx = useRender();
  const value = textOf(b, ctx.lang, path);
  const ru = textOf(b, 'ru', path);
  if (ctx.mode === 'static') {
    const shown = value || ru;
    if (!shown) return null;
    return createElement(as, { className, 'data-i18n': `${b.id}.${path}`, href }, shown);
  }
  if (!value && !ru && !always && ctx.selectedId !== b.id) return null;
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' && !multiline && !e.shiftKey) {
      e.preventDefault();
      (e.currentTarget as HTMLElement).blur();
    }
    if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur();
    e.stopPropagation();
  };
  return createElement(
    as,
    {
      key: value,
      className: `${className ?? ''} ed-text`.trim(),
      contentEditable: true,
      suppressContentEditableWarning: true,
      spellCheck: false,
      'data-path': path,
      'data-ph': ru || '…',
      'data-missing': !value && ru ? 'true' : undefined,
      href,
      onKeyDown,
      onBlur: (e: React.FocusEvent<HTMLElement>) => {
        const next = editedText(e.currentTarget).replace(/\n$/, '');
        if (next !== value) ctx.onText?.(b.id, path, next);
      },
    },
    value,
  );
}
