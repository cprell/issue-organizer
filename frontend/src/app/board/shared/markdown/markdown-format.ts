/**
 * Formatting for the Markdown toolbar, as pure functions: each takes the text with the
 * selection of the textarea and returns the new text with the new selection. No DOM, so the
 * logic is tested on its own; the editor only reads and writes the textarea.
 */

/** Text with a selection, as `selectionStart` and `selectionEnd` of a textarea give it. */
export interface TextSelection {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

/**
 * Puts markers around the selection (`**bold**`). The selected text stays selected, so a second
 * format can follow. With nothing selected the markers are inserted and the cursor goes between
 * them, ready for typing.
 */
export function wrapSelection(
  { text, start, end }: TextSelection,
  before: string,
  after = before,
): TextSelection {
  const selected = text.slice(start, end);
  return {
    text: text.slice(0, start) + before + selected + after + text.slice(end),
    start: start + before.length,
    end: end + before.length,
  };
}

/** Inline code; a selection over several lines becomes a fenced code block. */
export function wrapCode(selection: TextSelection): TextSelection {
  const multiline = selection.text.slice(selection.start, selection.end).includes('\n');
  return multiline ? wrapSelection(selection, '```\n', '\n```') : wrapSelection(selection, '`');
}

/**
 * A link: the selected text becomes the link text and the placeholder `url` is selected, so
 * typing replaces it. With nothing selected the cursor goes into the brackets for the text.
 */
export function insertLink({ text, start, end }: TextSelection): TextSelection {
  const label = text.slice(start, end);
  const result = text.slice(0, start) + `[${label}](url)` + text.slice(end);
  if (label === '') {
    return { text: result, start: start + 1, end: start + 1 };
  }
  const urlStart = start + label.length + 3; // after "[", the label and "]("
  return { text: result, start: urlStart, end: urlStart + 'url'.length };
}

/**
 * Puts a prefix (`# `, `- `, `- [ ] `, `> `) in front of every line the selection touches. Over
 * several lines, blank lines are left alone, so a list gets no empty items. The selection moves
 * with the text.
 */
export function prefixLines({ text, start, end }: TextSelection, prefix: string): TextSelection {
  const firstLineStart = text.lastIndexOf('\n', start - 1) + 1;
  // A selection that ends right after a line break does not touch the next line.
  const lastLineEnd = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const nextBreak = text.indexOf('\n', lastLineEnd);
  const blockEnd = nextBreak === -1 ? text.length : nextBreak;

  const lines = text.slice(firstLineStart, blockEnd).split('\n');
  const prefixed = lines.map((line) => lines.length === 1 || line.trim() !== '');
  const block = lines.map((line, i) => (prefixed[i] ? prefix + line : line)).join('\n');
  const added = prefixed.filter(Boolean).length * prefix.length;

  return {
    text: text.slice(0, firstLineStart) + block + text.slice(blockEnd),
    start: start + (prefixed[0] ? prefix.length : 0),
    end: end + added,
  };
}

/**
 * The text that holds the place of an image while it uploads. The number tells several
 * uploads apart; the empty URL keeps the preview from requesting anything.
 */
export function uploadPlaceholder(uploadId: number): string {
  return `![Bild wird hochgeladen … (${uploadId})]()`;
}

/**
 * Inserts a block (an image placeholder) at the cursor, in place of a selection, on a line of
 * its own: a line break is added before it unless the cursor is at the start of a line, and
 * after it unless the cursor is at the end of one. The cursor goes behind the block.
 */
export function insertBlock({ text, start, end }: TextSelection, block: string): TextSelection {
  const before = start === 0 || text[start - 1] === '\n' ? '' : '\n';
  const after = end === text.length || text[end] === '\n' ? '' : '\n';
  const inserted = before + block + after;
  const cursor = start + before.length + block.length;
  return { text: text.slice(0, start) + inserted + text.slice(end), start: cursor, end: cursor };
}

/**
 * Replaces a placeholder with its final text (or removes it with ''). The selection keeps its
 * place in the text: positions behind the placeholder move by the change in length. Returns
 * undefined when the placeholder is gone, because the user deleted it meanwhile.
 */
export function replacePlaceholder(
  { text, start, end }: TextSelection,
  placeholder: string,
  replacement: string,
): TextSelection | undefined {
  const at = text.indexOf(placeholder);
  if (at === -1) {
    return undefined;
  }
  const shift = replacement.length - placeholder.length;
  const placeholderEnd = at + placeholder.length;
  const move = (position: number) => {
    if (position <= at) {
      return position;
    }
    if (position >= placeholderEnd) {
      return position + shift;
    }
    // Inside the placeholder (the user clicked into it): behind the replacement.
    return at + replacement.length;
  };
  return {
    text: text.slice(0, at) + replacement + text.slice(placeholderEnd),
    start: move(start),
    end: move(end),
  };
}

/**
 * The Markdown of an uploaded image: `![name](/api/images/7)`. The alt text is the file name
 * without its extension ("Bild" if nothing is left); brackets and backslashes are escaped, so a
 * name like `a]b.png` cannot end the alt text early.
 */
export function imageMarkdown(fileName: string, url: string): string {
  const name = fileName.replace(/\.[^.]*$/, '').trim() || 'Bild';
  const alt = name.replace(/[\\[\]]/g, (char) => `\\${char}`);
  return `![${alt}](${url})`;
}
