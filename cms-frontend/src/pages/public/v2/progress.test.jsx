import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicLayoutV2 from './PublicLayoutV2';

describe('scroll progress', () => {
  test('keeps the reading pages free of the old progress hairline', () => {
    render(
      <MemoryRouter>
        <PublicLayoutV2>
          <section>content</section>
        </PublicLayoutV2>
      </MemoryRouter>
    );

    const bar = document.querySelector('.v2-progress');
    expect(bar).toBeNull();
  });
});
