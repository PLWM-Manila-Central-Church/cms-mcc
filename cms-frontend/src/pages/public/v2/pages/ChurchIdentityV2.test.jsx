import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ChurchIdentityV2 from './ChurchIdentityV2';

const renderPage = () =>
  render(
    <MemoryRouter>
      <ChurchIdentityV2 />
    </MemoryRouter>
  );

describe('ChurchIdentityV2', () => {
  test('displays the supplied wordmarks and keeps the meaning of the name', () => {
    renderPage();
    expect(screen.getByRole('img', { name: /blue wordmark/i })).toHaveAttribute('src', '/v2/mcc-blue.png');
    expect(screen.getByRole('img', { name: /white wordmark/i })).toHaveAttribute('src', '/v2/mcc-white.png');
    expect(screen.getByRole('heading', { name: /philippine life word mission/i })).toBeInTheDocument();
    expect(screen.getByText(/word of life/i)).toBeInTheDocument();
  });

  test('keeps Life, Word and Mission with their descriptions', () => {
    renderPage();
    expect(screen.getByText('Life')).toBeInTheDocument();
    expect(screen.getByText(/the gospel of jesus christ — the word that gives eternal life/i)).toBeInTheDocument();
    expect(screen.getByText('Word')).toBeInTheDocument();
    expect(screen.getByText('Mission')).toBeInTheDocument();
  });

  test('keeps the closing verse', () => {
    renderPage();
    expect(screen.getByText(/declare his glory among the nations/i)).toBeInTheDocument();
    expect(screen.getByText(/psalm 96:3/i)).toBeInTheDocument();
  });
});
