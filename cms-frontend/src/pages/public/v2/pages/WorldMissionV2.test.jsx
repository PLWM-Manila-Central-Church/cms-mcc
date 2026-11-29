import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WorldMissionV2 from './WorldMissionV2';

const renderPage = () =>
  render(
    <MemoryRouter>
      <WorldMissionV2 />
    </MemoryRouter>
  );

describe('WorldMissionV2', () => {
  test('keeps the psalm and the mission paragraph', () => {
    renderPage();
    expect(screen.getByText(/i shall not die, but live/i)).toBeInTheDocument();
    expect(screen.getByText(/psalm 118:17/i)).toBeInTheDocument();
    expect(screen.getByText(/mother church of plwm/i)).toBeInTheDocument();
  });

  test('keeps the three numbers', () => {
    renderPage();
    expect(screen.getByText('108')).toBeInTheDocument();
    expect(screen.getByText('PLWM Churches')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
    expect(screen.getByText('Mission Branches')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Major Island Groups')).toBeInTheDocument();
  });

  test('keeps all four region cards with their places', () => {
    renderPage();
    expect(screen.getByText('Manila Region')).toBeInTheDocument();
    expect(screen.getByText(/metro manila, calabarzon, cavite, batangas/i)).toBeInTheDocument();
    expect(screen.getByText('Visayas')).toBeInTheDocument();
    expect(screen.getByText('Mindanao')).toBeInTheDocument();
    expect(screen.getByText('Palawan & Islands')).toBeInTheDocument();
  });

  test('links to the mission status page', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /view the mission directory/i })).toHaveAttribute(
      'href',
      '/v2/world-mission/status'
    );
  });
});
