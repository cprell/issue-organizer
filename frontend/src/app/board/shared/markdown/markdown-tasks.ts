/**
 * A task list item as marked recognises it: a list item (`-`, `*`, `+` or `1.`/`1)`), possibly
 * indented or inside a quote, then `[ ]`, `[x]` or `[X]`, then a space and some text (marked's
 * `listIsTask`: without text it is no task). Group 1 is everything before the box, group 2 the
 * box's mark.
 */
const TASK = /^((?:[ \t]*>)*[ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]+)\[([ xX])\](?=[ \t]+\S)/;

/** Indentation and quote markers in front of a line's content. */
const PREFIX = /^(?:[ \t]*>)*[ \t]*/;

/** The start of a fenced code block: three or more ` or ~. */
const FENCE = /^(`{3,}|~{3,})/;

/**
 * Ticks or unticks the task with the given number (0 is the first task of the text, counted
 * the way the rendered checkboxes are numbered). Tasks inside fenced code blocks do not count,
 * since marked shows them as code. Returns undefined if the text has no such task.
 */
export function toggleTask(text: string, index: number): string | undefined {
  const lines = text.split('\n');
  let fence: string | undefined;
  let count = 0;

  for (let i = 0; i < lines.length; i++) {
    const content = lines[i].replace(PREFIX, '').trimEnd();
    if (fence) {
      // Closed by a line of the same character, at least as long as the opening one.
      if (content.length >= fence.length && content === fence[0].repeat(content.length)) {
        fence = undefined;
      }
      continue;
    }
    const opening = FENCE.exec(content);
    if (opening) {
      fence = opening[1];
      continue;
    }

    const task = TASK.exec(lines[i]);
    if (task && count++ === index) {
      const mark = task[2] === ' ' ? 'x' : ' ';
      lines[i] = `${task[1]}[${mark}]${lines[i].slice(task[0].length)}`;
      return lines.join('\n');
    }
  }
  return undefined;
}
