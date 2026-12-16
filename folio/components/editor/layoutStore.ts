'use client';
import { create } from 'zustand';
import type { LayoutInfo } from '../resume/Resume';

export const useLayout = create<LayoutInfo & { set: (l: LayoutInfo) => void }>((set) => ({
  pages: 1,
  overflow: false,
  lastFill: 0,
  set: (l) => set(l),
}));
