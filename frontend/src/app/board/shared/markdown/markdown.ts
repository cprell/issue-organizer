import DOMPurify from 'dompurify';
import { Marked } from 'marked';

/**
 * Markdown as GitHub writes it in issues: tables, task lists, strikethrough, autolinks, and a
 * single line break stays a line break (so plain text written before Markdown still reads well).
 */
const markdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // Raw HTML in the text is shown as text, not interpreted. Plain Markdown is enough here.
    html: ({ text }) => escapeHtml(text),
  },
});

/**
 * Own DOMPurify instance, so the hook below does not change the global one. DOMPurify removes
 * everything that could run code: script and style elements, on* attributes, javascript: links.
 */
const purifier = DOMPurify(window);
purifier.addHook('afterSanitizeAttributes', (node) => {
  // Links open in a new tab, so the board stays open; noopener keeps the new page away from it.
  if (node.tagName === 'A' && node.hasAttribute('href')) {
    node.setAttribute('href', withScheme(node.getAttribute('href') ?? ''));
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

/**
 * Turns Markdown into HTML that is safe to put into the page. The text is user input, so the
 * HTML is always cleaned: marked itself does not protect against XSS.
 */
export function renderMarkdown(text: string): string {
  const html = markdown.parse(text, { async: false });
  return purifier.sanitize(html, { USE_PROFILES: { html: true } });
}

/**
 * `[Docs](www.example.com)` would be a path relative to the app (localhost:4200/www.example.com).
 * Tickets have no use for relative links, so a link without a scheme gets https://. Runs after
 * DOMPurify has checked the href, and a link with a scheme (e.g. mailto:) stays as it is.
 */
function withScheme(href: string): string {
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(href);
  const isLocal = /^[/#?]/.test(href);
  return hasScheme || isLocal || href === '' ? href : `https://${href}`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
