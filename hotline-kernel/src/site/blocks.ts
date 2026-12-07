/**
 * Page content as data. One block list renders to both the HTML page and its
 * markdown mirror, so the two can never drift apart.
 */
export type Block =
  | { readonly kind: 'h2'; readonly text: string }
  | { readonly kind: 'p'; readonly text: string }
  | { readonly kind: 'ul'; readonly items: readonly string[] }
  | { readonly kind: 'ol'; readonly items: readonly string[] }
  | {
    readonly kind: 'table';
    readonly head: readonly string[];
    readonly rows: readonly (readonly string[])[];
  };

export const escapeHtml = (text: string): string => text
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

/** Backslash-escape the characters that would turn prose into markdown syntax. */
export const escapeMd = (text: string): string => text.replace(/[\\`*_[\]<>]/gu, '\\$&');

const cells = (tag: 'td' | 'th', row: readonly string[]): string =>
  `<tr>${row.map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`).join('')}</tr>`;

const blockHtml = (block: Block): string => {
  if (block.kind === 'table') {
    return `<table><thead>${cells('th', block.head)}</thead>`
      + `<tbody>${block.rows.map((r) => cells('td', r)).join('')}</tbody></table>`;
  }
  if (block.kind === 'ul' || block.kind === 'ol') {
    return `<${block.kind}>${block.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</${block.kind}>`;
  }
  return `<${block.kind}>${escapeHtml(block.text)}</${block.kind}>`;
};

const mdRow = (row: readonly string[]): string =>
  `| ${row.map((c) => escapeMd(c).replaceAll('|', '\\|')).join(' | ')} |`;

const blockMd = (block: Block): string => {
  if (block.kind === 'table') {
    return [mdRow(block.head), mdRow(block.head.map(() => '---')), ...block.rows.map(mdRow)].join('\n');
  }
  if (block.kind === 'ul') {
    return block.items.map((i) => `- ${escapeMd(i)}`).join('\n');
  }
  if (block.kind === 'ol') {
    return block.items.map((i, n) => `${String(n + 1)}. ${escapeMd(i)}`).join('\n');
  }
  return block.kind === 'h2' ? `## ${escapeMd(block.text)}` : escapeMd(block.text);
};

export const blocksToHtml = (blocks: readonly Block[]): string => blocks.map(blockHtml).join('\n');

export const blocksToMarkdown = (blocks: readonly Block[]): string => blocks.map(blockMd).join('\n\n');
