import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { parseBlocks } from '@/lib/markdown';
import { Markdown } from './Markdown';

describe('Markdown', () => {
  it('groups lines into paragraphs, headings and lists', () => {
    expect(parseBlocks('# Plan\nFirst line\nsame para\n\n- a\n- b\n1. one\n2) two')).toEqual([
      { kind: 'h', text: 'Plan' },
      { kind: 'p', text: 'First line same para' },
      { kind: 'ul', items: ['a', 'b'] },
      { kind: 'ol', items: ['one', 'two'] },
    ]);
  });

  it('renders inline formatting as elements, never as HTML', () => {
    const { container } = render(
      <Markdown>{'Do **this** then *that* with `code` <img src=x onerror=alert(1)>'}</Markdown>,
    );
    expect(screen.getByText('this').tagName).toBe('STRONG');
    expect(screen.getByText('that').tagName).toBe('EM');
    expect(screen.getByText('code').tagName).toBe('CODE');
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
