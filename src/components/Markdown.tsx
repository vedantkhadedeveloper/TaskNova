/**
 * A deliberately small Markdown renderer for assistant replies. It builds React
 * elements directly and never injects HTML, so model output cannot run script.
 * Supports paragraphs, headings, bullet and numbered lists, **bold**, *italic*
 * and `code`: what the assistant is instructed to use.
 */
import type { ReactNode } from 'react';
import { parseBlocks } from '@/lib/markdown';

/** Inline formatting: `code`, **bold**, *italic* / _italic_. */
function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(re)) {
    const token = match[0];
    if (match.index > last) out.push(text.slice(last, match.index));
    if (token.startsWith('`')) {
      out.push(
        <code
          key={key++}
          className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.85em] dark:bg-zinc-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') || token.startsWith('__')) {
      out.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else {
      out.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {parseBlocks(children).map((block, i) => {
        if (block.kind === 'h') {
          return (
            <p key={i} className="font-semibold">
              {renderInline(block.text)}
            </p>
          );
        }
        if (block.kind === 'p') return <p key={i}>{renderInline(block.text)}</p>;
        const List = block.kind;
        return (
          <List
            key={i}
            className={List === 'ul' ? 'list-disc space-y-1 pl-5' : 'list-decimal space-y-1 pl-5'}
          >
            {block.items.map((item, j) => (
              <li key={j}>{renderInline(item)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
