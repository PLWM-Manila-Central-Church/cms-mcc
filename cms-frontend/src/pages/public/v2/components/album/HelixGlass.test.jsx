import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/react';
import HelixSpine from './HelixSpine';

describe('Helix visual layers', () => {
  test('uses the same geometry for the full quiet spine and the animated trace', () => {
    const { container } = render(<HelixSpine />);
    const base = container.querySelector('.v2-helix-quiet');
    const trace = container.querySelector('.v2-helix-traced');
    expect(base.getAttribute('href')).toBe(trace.getAttribute('href'));
  });
});
