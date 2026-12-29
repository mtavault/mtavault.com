import type MarkdownIt from 'markdown-it';

const UNDERLINE = /^<u>([\s\S]+?)<\/u>/i;
const TASK = /^\[([ x])\]\s+/i;

/** Markdown has no underline, the editor writes it as "<u>text</u>". All other html stays plain text. */
export function underline(markdown: MarkdownIt) {
  markdown.inline.ruler.before('html_inline', 'underline', (state, silent) => {
    const match = state.src.slice(state.pos, state.posMax).match(UNDERLINE);
    if (!match) return false;

    const end = state.pos + match[0].length;

    if (!silent) {
      const { posMax } = state;
      state.pos += '<u>'.length;
      state.posMax = end - '</u>'.length;

      state.push('underline_open', 'u', 1);
      state.md.inline.tokenize(state);
      state.push('underline_close', 'u', -1);

      state.posMax = posMax;
    }

    state.pos = end;
    return true;
  });
}

/** Turns "- [x] Done" into a checkbox */
export function taskLists(markdown: MarkdownIt) {
  markdown.core.ruler.push('task_lists', (state) => {
    state.tokens.forEach((token, index) => {
      const item = state.tokens[index - 2];
      const text = token.children?.[0];
      const match = token.type === 'inline' && item?.type === 'list_item_open' && text?.type === 'text' && text.content.match(TASK);
      if (!match) return;

      text.content = text.content.slice(match[0].length);
      item.attrJoin('class', 'task');

      const checkbox = new state.Token('task_checkbox', 'input', 0);
      checkbox.meta = { isChecked: match[1] !== ' ' };
      token.children!.unshift(checkbox);
    });
  });

  markdown.renderer.rules.task_checkbox = (tokens, index) => `<input type="checkbox" disabled${tokens[index]!.meta.isChecked ? ' checked' : ''}>`;
}
