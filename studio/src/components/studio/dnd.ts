export const DND_MIME = 'application/x-usta-block';

export type DragPayload = { kind: 'new'; type: string } | { kind: 'custom'; id: string } | { kind: 'move'; id: string };

export function setDrag(e: React.DragEvent, payload: DragPayload) {
  e.dataTransfer.setData(DND_MIME, JSON.stringify(payload));
  e.dataTransfer.setData('text/plain', JSON.stringify(payload));
  e.dataTransfer.effectAllowed = payload.kind === 'move' ? 'move' : 'copy';
}

export function getDrag(e: React.DragEvent): DragPayload | null {
  const raw = e.dataTransfer.getData(DND_MIME) || e.dataTransfer.getData('text/plain');
  try {
    const p = JSON.parse(raw);
    return p && typeof p.kind === 'string' ? p : null;
  } catch {
    return null;
  }
}

export function isOurDrag(e: React.DragEvent) {
  return Array.from(e.dataTransfer.types).some((t) => t === DND_MIME || t === 'text/plain');
}

/** Index where a dragged item would be inserted, from the cursor Y and the children rects. */
export function dropIndexFromY(container: HTMLElement, selector: string, clientY: number): { index: number; top: number } {
  const els = Array.from(container.querySelectorAll<HTMLElement>(selector));
  const base = container.getBoundingClientRect().top;
  for (let i = 0; i < els.length; i++) {
    const r = els[i].getBoundingClientRect();
    if (clientY < r.top + r.height / 2) return { index: i, top: r.top - base };
  }
  const last = els[els.length - 1];
  return { index: els.length, top: last ? last.getBoundingClientRect().bottom - base : 0 };
}
