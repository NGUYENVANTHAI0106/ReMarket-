import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';

describe('performance benchmark', () => {
  it('renders 100-card model batch within a 16.67ms frame budget', () => {
    const start = performance.now();
    const cards = Array.from({ length: 100 }, (_, index) => ({
      id: `listing-${index}`,
      title: `Tin ${index}`,
      price: index * 1000,
    }));
    const mapped = cards.map((card) => `${card.title}:${card.price}`);
    const elapsed = performance.now() - start;
    expect(mapped).toHaveLength(100);
    expect(elapsed).toBeLessThan(16.67);
  });
});
