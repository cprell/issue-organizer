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
    // An image is a link to itself, so a click shows a large screenshot in full size in a new
    // tab (the hook below adds target and rel). DOMPurify still checks both URLs.
    image: ({ href, title, text }) => {
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
      const image = `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttribute}>`;
      return `<a href="${escapeHtml(href)}">${image}</a>`;
    },
  },
  // Before rendering, so DOMPurify checks the final href (see withScheme).
  walkTokens: (token) => {
    if (token.type === 'link') {
      token.href = withScheme(token.href);
    }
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
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export interface RenderOptions {
  /**
   * Leaves the checkboxes of task lists enabled and numbers them in order (`data-task-index`,
   * 0 for the first), so a click can be traced back to its task (see toggleTask).
   */
  readonly clickableTasks?: boolean;
}

/**
 * Turns Markdown into HTML that is safe to put into the page. The text is user input, so the
 * HTML is always cleaned: marked itself does not protect against XSS.
 */
export function renderMarkdown(text: string, options: RenderOptions = {}): string {
  const html = markdown.parse(text, { async: false });
  const clean = purifier.sanitize(html, { USE_PROFILES: { html: true } });
  return options.clickableTasks ? enableTasks(clean) : clean;
}

/**
 * Runs after DOMPurify and only removes `disabled` and sets numbers, so it adds nothing unsafe.
 * Raw HTML is shown as text, so every checkbox left is one of a task list.
 */
function enableTasks(html: string): string {
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('input[type=checkbox]').forEach((box, index) => {
    box.removeAttribute('disabled');
    box.setAttribute('data-task-index', String(index));
  });
  return template.innerHTML;
}

/**
 * `[Docs](www.example.com)` would be a path relative to the app (localhost:4200/www.example.com).
 * Tickets have no use for relative links, so a link without a scheme gets https://.
 *
 * `host:port` (localhost:4200) looks like a scheme to DOMPurify, which would drop the href, so
 * this runs before DOMPurify and treats "word, colon, digit" as a port. Known schemes stay as
 * they are, also tel:+49...; other schemes (javascript:) stay too, and DOMPurify removes them.
 */
function withScheme(href: string): string {
  const knownScheme = /^(https?|mailto|tel):/i.test(href);
  const otherScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(href);
  const isLocal = /^[/#?]/.test(href);
  return knownScheme || otherScheme || isLocal || href === '' ? href : `https://${href}`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
