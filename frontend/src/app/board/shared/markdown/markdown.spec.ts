import { RenderOptions, renderMarkdown } from './markdown';

/** Parses the rendered HTML, so the tests look at elements instead of exact strings. */
function render(text: string, options?: RenderOptions): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = renderMarkdown(text, options);
  return container;
}

describe('renderMarkdown', () => {
  it('formats headings, emphasis, lists, code and quotes', () => {
    const html = render(
      '# Title\n\n**bold** *italic* `code`\n\n- one\n- two\n\n> quote\n\n```\nblock\n```',
    );

    expect(html.querySelector('h1')?.textContent).toBe('Title');
    expect(html.querySelector('strong')?.textContent).toBe('bold');
    expect(html.querySelector('em')?.textContent).toBe('italic');
    expect(html.querySelector('p code')?.textContent).toBe('code');
    expect(html.querySelectorAll('ul li')).toHaveLength(2);
    expect(html.querySelector('blockquote')?.textContent?.trim()).toBe('quote');
    expect(html.querySelector('pre code')?.textContent).toBe('block\n');
  });

  it('knows the GitHub extras: tables, task lists, strikethrough, autolinks', () => {
    const html = render(
      '| A | B |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] open\n\n~~old~~ https://example.com',
    );

    expect(html.querySelectorAll('table td')).toHaveLength(2);
    const boxes = html.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    expect([...boxes].map((box) => box.checked)).toEqual([true, false]);
    expect(html.querySelector('del')?.textContent).toBe('old');
    expect(html.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
  });

  it('shows task checkboxes read-only by default', () => {
    const box = render('- [ ] open').querySelector('input');

    expect(box?.disabled).toBe(true);
    expect(box?.hasAttribute('data-task-index')).toBe(false);
  });

  it('enables and numbers the task checkboxes when asked to', () => {
    const html = render('- [ ] a\n  - [x] b\n\n```\n- [ ] code\n```\n\n- [ ] c', {
      clickableTasks: true,
    });
    const boxes = [...html.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];

    expect(boxes.map((box) => box.dataset['taskIndex'])).toEqual(['0', '1', '2']);
    expect(boxes.map((box) => box.disabled)).toEqual([false, false, false]);
    expect(boxes.map((box) => box.checked)).toEqual([false, true, false]);
  });

  it('keeps single line breaks, like GitHub issues', () => {
    expect(render('Line 1\nLine 2').querySelector('br')).not.toBeNull();
  });

  it('opens links in a new tab without access to the board', () => {
    const link = render('[Docs](https://example.com)').querySelector('a');

    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('treats a link without scheme as a web address, not as a page of the app', () => {
    const href = (text: string) => render(text).querySelector('a')?.getAttribute('href');

    expect(href('[Google](www.google.de)')).toBe('https://www.google.de');
    expect(href('[Dev](localhost:4200/board)')).toBe('https://localhost:4200/board');
    expect(href('[Wiki](example.com:8080)')).toBe('https://example.com:8080');
    expect(href('[Call](tel:+49123)')).toBe('tel:+49123');
    expect(href('[Docs](https://example.com/a)')).toBe('https://example.com/a');
    expect(href('[Mail](mailto:me@example.com)')).toBe('mailto:me@example.com');
    expect(href('[Top](#top)')).toBe('#top');
  });

  it('makes an image a link to itself that opens in a new tab', () => {
    const html = render('![crash screen](/api/images/7 "Start")');
    const link = html.querySelector('a');
    const image = link?.querySelector('img');

    expect(link?.getAttribute('href')).toBe('/api/images/7');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(image?.getAttribute('src')).toBe('/api/images/7');
    expect(image?.getAttribute('alt')).toBe('crash screen');
    expect(image?.getAttribute('title')).toBe('Start');
  });

  describe('removes everything that could run code', () => {
    it('shows raw HTML as text', () => {
      const html = render('<script>alert(1)</script>\n\n<b>bold</b>');

      expect(html.querySelector('script')).toBeNull();
      expect(html.querySelector('b')).toBeNull();
      expect(html.textContent).toContain('<b>bold</b>');
    });

    it('drops javascript: links', () => {
      const link = render('[click](javascript:alert(1))').querySelector('a');

      expect(link?.getAttribute('href') ?? '').not.toContain('javascript');
    });

    it('drops javascript: in an image, in its src and in its link', () => {
      const html = render('![x](javascript:alert(1))');

      expect(html.querySelector('img')?.getAttribute('src') ?? '').not.toContain('javascript');
      expect(html.querySelector('a')?.getAttribute('href') ?? '').not.toContain('javascript');
    });

    it('drops event handlers smuggled into an image', () => {
      const image = render('![x](x.png" onerror="alert(1))').querySelector('img');

      expect(image?.hasAttribute('onerror') ?? false).toBe(false);
    });
  });
});
