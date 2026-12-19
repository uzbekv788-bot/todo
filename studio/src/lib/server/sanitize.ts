import 'server-only';
import sanitizeHtml from 'sanitize-html';

const SVG_TAGS = ['svg', 'path', 'circle', 'rect', 'g', 'line', 'polyline', 'polygon', 'ellipse', 'defs', 'lineargradient', 'stop', 'use', 'title'];
const SVG_ATTRS = ['viewBox', 'viewbox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height', 'points', 'transform', 'xmlns', 'fill-rule', 'clip-rule', 'opacity', 'offset', 'stop-color', 'aria-hidden', 'focusable'];

/** Clean HTML received from the Chrome extension: no scripts, handlers, iframes or javascript: URLs. */
export function sanitizeBlockHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'section', 'div', 'span', 'header', 'footer', 'nav', 'main', 'article', 'aside', 'figure', 'figcaption',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'img', 'picture', 'source', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 's', 'small', 'sup', 'sub',
      'br', 'hr', 'blockquote', 'q', 'cite', 'code', 'pre', 'mark', 'time', 'address', 'dl', 'dt', 'dd',
      'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'button', 'label', 'input', 'form', 'select', 'option', 'textarea',
      ...SVG_TAGS,
    ],
    allowedAttributes: {
      '*': ['class', 'id', 'data-*', 'aria-*', 'role', 'title', 'lang', 'dir'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding'],
      source: ['srcset', 'type', 'media', 'sizes'],
      input: ['type', 'placeholder', 'name', 'value'],
      textarea: ['placeholder', 'name', 'rows'],
      button: ['type'],
      time: ['datetime'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan', 'scope'],
      ...Object.fromEntries(SVG_TAGS.map((t) => [t, SVG_ATTRS])),
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'data'],
    allowedSchemesByTag: { img: ['http', 'https', 'data'], source: ['http', 'https', 'data'] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.target === '_blank' ? { ...attribs, rel: 'noopener noreferrer' } : attribs,
      }),
      form: () => ({ tagName: 'div', attribs: {} }),
    },
    parser: { lowerCaseAttributeNames: false },
  }).trim();
}

export function sanitizeText(value: unknown, max = 5000): string {
  if (typeof value !== 'string') return '';
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).slice(0, max);
}
