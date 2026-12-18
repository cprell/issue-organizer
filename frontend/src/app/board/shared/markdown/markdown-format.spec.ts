import { TextSelection, insertLink, prefixLines, wrapCode, wrapSelection } from './markdown-format';

/**
 * Writes a selection as text with markers, so the tests read like the textarea: `|` is the
 * cursor, `[` and `]` the ends of a selection. Example: 'a [bc] d'.
 */
function parse(marked: string): TextSelection {
  const cursor = marked.indexOf('|');
  if (cursor !== -1) {
    return { text: marked.replace('|', ''), start: cursor, end: cursor };
  }
  const start = marked.indexOf('[');
  const end = marked.indexOf(']') - 1;
  return { text: marked.replace('[', '').replace(']', ''), start, end };
}

function show({ text, start, end }: TextSelection): string {
  return start === end
    ? text.slice(0, start) + '|' + text.slice(start)
    : text.slice(0, start) + '[' + text.slice(start, end) + ']' + text.slice(end);
}

describe('wrapSelection', () => {
  it('wraps the selection and keeps it selected', () => {
    expect(show(wrapSelection(parse('a [bc] d'), '**'))).toBe('a **[bc]** d');
  });

  it('inserts the markers with the cursor between them when nothing is selected', () => {
    expect(show(wrapSelection(parse('a | d'), '*'))).toBe('a *|* d');
  });

  it('takes a different closing marker', () => {
    expect(show(wrapSelection(parse('[x]'), '<', '>'))).toBe('<[x]>');
  });
});

describe('wrapCode', () => {
  it('uses inline code for a selection on one line', () => {
    expect(show(wrapCode(parse('run [npm test] now')))).toBe('run `[npm test]` now');
  });

  it('uses a fenced block for a selection over several lines', () => {
    expect(show(wrapCode(parse('[a\nb]')))).toBe('```\n[a\nb]\n```');
  });
});

describe('insertLink', () => {
  it('makes the selection the link text and selects the url placeholder', () => {
    expect(show(insertLink(parse('see [docs] here')))).toBe('see [docs]([url]) here');
  });

  it('puts the cursor into the brackets when nothing is selected', () => {
    expect(show(insertLink(parse('see |')))).toBe('see [|](url)');
  });
});

describe('prefixLines', () => {
  it('prefixes the line of the cursor, even in the middle of it', () => {
    expect(show(prefixLines(parse('one\ntw|o\nthree'), '# '))).toBe('one\n# tw|o\nthree');
  });

  it('prefixes an empty line, so the user can start typing a list item', () => {
    expect(show(prefixLines(parse('one\n|'), '- [ ] '))).toBe('one\n- [ ] |');
  });

  it('prefixes every selected line and keeps the selection on the same text', () => {
    // Markers do not fit around a line break here, so the selection is given by hand.
    const result = prefixLines({ text: 'a\nb\nc', start: 0, end: 3 }, '- ');

    expect(result).toEqual({ text: '- a\n- b\nc', start: 2, end: 7 });
  });

  it('skips blank lines inside a selection over several lines', () => {
    const result = prefixLines({ text: 'a\n\nb', start: 0, end: 4 }, '> ');

    expect(result).toEqual({ text: '> a\n\n> b', start: 2, end: 8 });
  });

  it('leaves the next line alone when the selection ends after a line break', () => {
    const result = prefixLines({ text: 'a\nb', start: 0, end: 2 }, '- ');

    expect(result.text).toBe('- a\nb');
  });
});
