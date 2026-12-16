'use client';

import { createContext, useContext } from 'react';
import type { ResumeDoc } from '@/lib/types';

export interface ResumeCtxValue {
  doc: ResumeDoc;
  editable: boolean;
  terms: string[];
  onEdit?: (path: string, value: string) => void;
}

export const ResumeCtx = createContext<ResumeCtxValue | null>(null);

export function useResumeCtx(): ResumeCtxValue {
  const v = useContext(ResumeCtx);
  if (!v) throw new Error('ResumeCtx missing');
  return v;
}
