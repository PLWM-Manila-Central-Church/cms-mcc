import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MissionSection from './MissionSection';

describe('MissionSection', () => {
  test('keeps the church story and verse close to the About link', () => {
    render(<MemoryRouter><MissionSection /></MemoryRouter>);
    expect(screen.getByText(/mother church of philippine life word mission/i)).toBeInTheDocument();
    expect(screen.getByText('Psalm 118:17')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'About our church' })).toHaveAttribute('href', '/v2/introduction');
  });
});
