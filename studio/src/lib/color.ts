function parseHex(hex: string): [number, number, number] | null {
  const h = hex.trim().replace('#', '');
  if (/^[0-9a-f]{3}$/i.test(h)) return [0, 1, 2].map((i) => parseInt(h[i] + h[i], 16)) as [number, number, number];
  if (/^[0-9a-f]{6}$/i.test(h)) return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  return null;
}

export function luminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0.5;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Readable text colour on top of the given background. */
export function readableOn(bg: string, dark = '#1C1B19', light = '#FFFFFF'): string {
  return luminance(bg) > 0.42 ? dark : light;
}

export function isHex(v: string): boolean {
  return parseHex(v) !== null;
}
