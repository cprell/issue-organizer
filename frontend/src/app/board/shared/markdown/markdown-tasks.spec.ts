import { renderMarkdown } from './markdown';
import { toggleTask } from './markdown-tasks';

/** The ticked state of the checkboxes marked renders, in order. */
function renderedBoxes(text: string): boolean[] {
  const container = document.createElement('div');
  container.innerHTML = renderMarkdown(text);
  return [...container.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].map(
    (box) => box.checked,
  );
}

describe('toggleTask', () => {
  it('ticks an open task and unticks a done one, also with a capital X', () => {
    const text = '- [ ] a\n- [x] b\n- [X] c';

    expect(toggleTask(text, 0)).toBe('- [x] a\n- [x] b\n- [X] c');
    expect(toggleTask(text, 1)).toBe('- [ ] a\n- [ ] b\n- [X] c');
    expect(toggleTask(text, 2)).toBe('- [ ] a\n- [x] b\n- [ ] c');
  });

  it('knows every kind of list item, nested and quoted ones included', () => {
    const text = '* [ ] star\n+ [ ] plus\n1. [ ] dot\n2) [ ] paren\n  - [ ] nested\n> - [ ] quoted';

    for (let i = 0; i < 6; i++) {
      expect(toggleTask(text, i)?.split('\n')[i]).toContain('[x]');
    }
    expect(toggleTask(text, 6)).toBeUndefined();
  });

  it('skips tasks in fenced code blocks', () => {
    const text = '```md\n- [ ] example\n```\n~~~\n- [ ] tilde\n~~~\n- [ ] real';

    expect(toggleTask(text, 0)?.endsWith('- [x] real')).toBe(true);
    expect(toggleTask(text, 1)).toBeUndefined();
  });

  it('does not end a code block at a shorter or different fence', () => {
    const text = '````\n```\n- [ ] in code\n~~~\n````\n- [ ] after';

    expect(toggleTask(text, 0)?.endsWith('- [x] after')).toBe(true);
  });

  it('ignores what marked does not take for a task', () => {
    // No text after the box, no space before it, no list item, box in the middle of the text.
    const text = '- [ ]\n-[ ] a\n[ ] a\n- a [ ] b';

    expect(toggleTask(text, 0)).toBeUndefined();
  });

  it('counts the tasks in the order marked renders their checkboxes', () => {
    const text = [
      '- [ ] one',
      '  - [x] nested',
      '',
      '```',
      '- [ ] code',
      '```',
      '',
      '> 1. [ ] quoted',
      '- [ ] last',
    ].join('\n');
    const boxes = renderedBoxes(text);

    expect(boxes).toEqual([false, true, false, false]);
    boxes.forEach((checked, index) => {
      const expected = boxes.map((box, i) => (i === index ? !checked : box));
      expect(renderedBoxes(toggleTask(text, index)!)).toEqual(expected);
    });
  });

  it('keeps the rest of the line and the text untouched', () => {
    expect(toggleTask('intro\n\n  - [ ]  spaced  text \nend', 0)).toBe(
      'intro\n\n  - [x]  spaced  text \nend',
    );
  });
});
