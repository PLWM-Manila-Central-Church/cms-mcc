import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StickyChapter from './StickyChapter';

describe('StickyChapter', () => {
  test('renders media with intrinsic size and a caption', () => {
    render(
      <StickyChapter
        id="mission"
        media={{ src: '/church.webp', alt: 'Church exterior', width: 2048, height: 1152 }}
        caption="Psalm 118:17"
      >
        <p>body copy</p>
      </StickyChapter>
    );

    expect(screen.getByRole('img', { name: 'Church exterior' })).toHaveAttribute('width', '2048');
    expect(screen.getByText('Psalm 118:17')).toBeInTheDocument();
    expect(screen.getByText('body copy')).toBeInTheDocument();
  });

  test('exposes the chapter as a labelled region', () => {
    render(
      <StickyChapter
        id="seminar"
        media={{ src: '/bible.webp', alt: 'Bible', width: 1920, height: 1280 }}
        caption="5 sessions"
      >
        <p>text</p>
      </StickyChapter>
    );
    expect(document.querySelector('#seminar')).toBeInTheDocument();
  });
});
