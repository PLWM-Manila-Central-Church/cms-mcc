import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MottoStrip from './MottoStrip';

describe('MottoStrip', () => {
  test('keeps the three words and the PLWM line', () => {
    render(
      <MemoryRouter>
        <MottoStrip />
      </MemoryRouter>
    );
    expect(screen.getByText(/One Mind/)).toBeInTheDocument();
    expect(screen.getByText(/Obedience/)).toBeInTheDocument();
    expect(screen.getByText(/Sacrifice/)).toBeInTheDocument();
    expect(screen.getByText(/mother church of PLWM/i)).toBeInTheDocument();
  });
});
