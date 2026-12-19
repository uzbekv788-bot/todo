import type { SVGProps } from 'react';

const P: Record<string, string> = {
  blocks: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  pages: 'M6 2h9l5 5v15H6zM14 2v6h6',
  chrome: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 6a4 4 0 110 8 4 4 0 010-8zM12 8h9M8.5 14L4 6.5M15.5 14L11 22',
  media: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15 9.5a1.5 1.5 0 100-.01',
  templates: 'M3 3h18v6H3zM3 13h8v8H3zM15 13h6v8h-6z',
  theme: 'M12 3a9 9 0 100 18c1 0 1.5-.8 1.5-1.5 0-1.2-1-1.6-1-2.5 0-.8.7-1.5 1.5-1.5H17a4 4 0 004-4c0-4.7-4-8.5-9-8.5zM7.5 12a1 1 0 100-.01M10 7.5a1 1 0 100-.01M15 7.5a1 1 0 100-.01',
  undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3',
  redo: 'M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3',
  desktop: 'M3 4h18v12H3zM8 20h8M12 16v4',
  tablet: 'M6 2h12v20H6zM11 18h2',
  mobile: 'M8 2h8v20H8zM11 18h2',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6A16.6 16.6 0 002 12s3.5 7 10 7a9.6 9.6 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2',
  trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
  grip: 'M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  chevron: 'M9 6l6 6-6 6',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  download: 'M12 3v12M7 10l5 5 5-5M4 19h16',
  upload: 'M12 21V9M7 14l5-5 5 5M4 5h16',
  reset: 'M4 4v6h6M20 20v-6h-6M5.5 15a7.5 7.5 0 0012.7 2.5M18.5 9A7.5 7.5 0 005.8 6.5',
  check: 'M5 12l5 5 9-10',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  text: 'M5 6V4h14v2M12 4v16M9 20h6',
  cms: 'M4 5h16M4 10h16M4 15h10M4 20h7',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  external: 'M14 4h6v6M10 14L20 4M19 13v7H4V5h7',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  alignL: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  alignC: 'M4 6h16M7 10h10M4 14h16M7 18h10',
  alignR: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  vTop: 'M4 4h16M8 8h8v6H8z',
  vMid: 'M4 12h4M16 12h4M8 8h8v8H8z',
  vBot: 'M4 20h16M8 10h8v6H8z',
  layoutL: 'M3 5h8v14H3zM14 7h7M14 11h7M14 15h5',
  layoutR: 'M13 5h8v14h-8zM3 7h7M3 11h7M3 15h5',
  layoutC: 'M5 3h14v8H5zM6 14h12M6 18h8',
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 16, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}
