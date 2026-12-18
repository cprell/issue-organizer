import {
  TextSelection,
  imageMarkdown,
  insertBlock,
  insertLink,
  prefixLines,
  replacePlaceholder,
  uploadPlaceholder,
  wrapCode,
  wrapSelection,
} from './markdown-format';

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

describe('image uploads', () => {
  const placeholder = uploadPlaceholder(1);

  it('makes a placeholder per upload that shows no image', () => {
    expect(placeholder).toBe('![Bild wird hochgeladen … (1)]()');
    expect(uploadPlaceholder(2)).not.toBe(placeholder);
  });

  describe('insertBlock', () => {
    it('puts the block on a line of its own, with the cursor behind it', () => {
      expect(show(insertBlock(parse('see|this'), 'IMG'))).toBe('see\nIMG|\nthis');
    });

    it('adds no extra line breaks at the start or end of a line', () => {
      expect(show(insertBlock(parse('|'), 'IMG'))).toBe('IMG|');
      expect(show(insertBlock(parse('a\n|\nb'), 'IMG'))).toBe('a\nIMG|\nb');
    });

    it('replaces a selection', () => {
      expect(show(insertBlock(parse('a\n[old]\nb'), 'IMG'))).toBe('a\nIMG|\nb');
    });
  });

  describe('replacePlaceholder', () => {
    const image = '![shot](/api/images/7)';

    it('replaces the placeholder and moves a cursor behind it by the change in length', () => {
      const text = `a\n${placeholder}\nb`;
      const cursor = text.length;

      const result = replacePlaceholder({ text, start: cursor, end: cursor }, placeholder, image);

      expect(result?.text).toBe(`a\n${image}\nb`);
      expect(result?.start).toBe(result!.text.length);
    });

    it('leaves a cursor in front of the placeholder where it is', () => {
      const result = replacePlaceholder(
        { text: `ab\n${placeholder}`, start: 1, end: 1 },
        placeholder,
        image,
      );

      expect([result?.start, result?.end]).toEqual([1, 1]);
    });

    it('puts a cursor from inside the placeholder behind the replacement', () => {
      const result = replacePlaceholder({ text: placeholder, start: 5, end: 5 }, placeholder, '');

      expect(result).toEqual({ text: '', start: 0, end: 0 });
    });

    it('removes the placeholder when the replacement is empty', () => {
      expect(replacePlaceholder(parse(`x${placeholder}|`), placeholder, '')).toEqual({
        text: 'x',
        start: 1,
        end: 1,
      });
    });

    it('gives up when the user deleted the placeholder meanwhile', () => {
      expect(replacePlaceholder(parse('nothing|'), placeholder, image)).toBeUndefined();
    });
  });

  describe('imageMarkdown', () => {
    it('uses the file name without extension as alt text', () => {
      expect(imageMarkdown('crash screen.png', '/api/images/7')).toBe(
        '![crash screen](/api/images/7)',
      );
    });

    it('falls back to "Bild" and escapes what would end the alt text', () => {
      expect(imageMarkdown('.png', '/x')).toBe('![Bild](/x)');
      expect(imageMarkdown('a]b[c\\.png', '/x')).toBe('![a\\]b\\[c\\\\](/x)');
    });
  });
});
