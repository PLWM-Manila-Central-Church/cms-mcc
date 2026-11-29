import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ImageTextRow from './ImageTextRow';

describe('ImageTextRow', () => {
  test('keeps the photograph with its alt text', () => {
    render(
      <ImageTextRow
        image={{ src: '/belief-1.webp', width: 800, height: 600, alt: 'Congregation praying' }}
        title="The Bible"
        body="We believe the Bible is the inspired Word of God."
      />
    );

    const image = screen.getByRole('img', { name: 'Congregation praying' });
    expect(image).toHaveAttribute('src', '/belief-1.webp');
    expect(image).toHaveAttribute('width', '800');
  });

  test('alternates side without losing reading order', () => {
    render(
      <ImageTextRow
        image={{ src: '/x.webp', width: 10, height: 10, alt: 'x' }}
        title="Salvation"
        body="By grace through faith."
        flip
      />
    );
    expect(screen.getByText('Salvation')).toBeInTheDocument();
    expect(screen.getByText(/by grace through faith/i)).toBeInTheDocument();
  });
});
