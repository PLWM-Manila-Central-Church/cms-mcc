import { describe, test, expect } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import YearMinimap from './YearMinimap';
import { YEARS } from '../../../../../data/archive';

const years = YEARS.map((entry) => entry.year);

function Destination() {
  return <output>{useLocation().hash}</output>;
}

function renderPicker(activeYear = 2026) {
  return render(
    <MemoryRouter initialEntries={['/v2/album']}>
      <YearMinimap years={years} activeYear={activeYear} hasCollections />
      <Destination />
    </MemoryRouter>
  );
}

describe('YearMinimap', () => {
  test('lists every archived year from newest to oldest', () => {
    renderPicker();
    const picker = screen.getByRole('combobox', { name: 'Jump to year' });
    const options = within(picker).getAllByRole('option').filter((option) => !option.disabled);
    expect(options.map((option) => Number(option.value))).toEqual(years);
  });

  test('shows the active year and links to the collections', () => {
    renderPicker(2011);
    expect(screen.getByRole('combobox', { name: 'Jump to year' })).toHaveValue('2011');
    expect(screen.getByRole('link', { name: 'Other collections' })).toHaveAttribute('href', '#other-collections');
  });

  test('writes a direct year link when a year is selected', () => {
    renderPicker();
    fireEvent.change(screen.getByRole('combobox', { name: 'Jump to year' }), { target: { value: '2003' } });
    expect(screen.getByText('#year-2003')).toBeInTheDocument();
  });
});
