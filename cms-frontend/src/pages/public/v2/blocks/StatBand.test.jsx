import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatBand from './StatBand';

describe('StatBand', () => {
  test('renders every stat with its exact digits', () => {
    render(
      <StatBand
        stats={[
          { value: '108', label: 'PLWM Churches' },
          { value: '60', label: 'Mission Branches' },
          { value: '3', label: 'Major Islands' },
        ]}
      />
    );

    expect(screen.getByText('108')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('PLWM Churches')).toBeInTheDocument();
  });

  test('is a list so counts are announced', () => {
    render(<StatBand stats={[{ value: '1', label: 'One' }]} />);
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });
});
