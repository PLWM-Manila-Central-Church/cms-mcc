import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/react';
import HelixSpine from './HelixSpine';

describe('HelixSpine', () => {
  test('draws two open strands and connecting crossbars, hidden from assistive tech', () => {
    const { container } = render(<HelixSpine />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    const strands = svg.querySelectorAll('path');
    expect(strands).toHaveLength(2);
    strands.forEach((strand) => {
      expect(strand).toHaveAttribute('fill', 'none');
      expect(strand.getAttribute('d')).toMatch(/^M /);
    });
    const links = [...svg.querySelectorAll('line')];
    expect(links.length).toBeGreaterThan(4);
    expect(links.every((link) => link.getAttribute('x1') !== link.getAttribute('x2'))).toBe(true);
  });
});
