import { calculateCartTotal, formatCartTotal, parsePriceRange } from './cartPricing';

describe('cart pricing', () => {
  it('parses fixed prices and ranges', () => {
    expect(parsePriceRange('$119.95')).toEqual({ min: 119.95, max: 119.95 });
    expect(parsePriceRange('$219–$279')).toEqual({ min: 219, max: 279 });
    expect(parsePriceRange('Contact us')).toBeNull();
  });

  it('adds package and service amounts while retaining quote-only services', () => {
    const total = calculateCartTotal([{
      totalPrice: 119.95,
      services: [{ price: '$99' }, { price: '$219–$279' }, { price: 'Contact us' }],
    }]);

    expect(total).toEqual({ min: 437.95, max: 497.95, quoteCount: 1 });
    expect(formatCartTotal(total)).toBe('$437.95–$497.95 + 1 quote');
  });

  it('shows quote-only totals when no priced service is available', () => {
    expect(formatCartTotal(calculateCartTotal([{
      totalPrice: 0,
      services: [{ price: 'Contact us' }],
    }]))).toBe('Quoted at service');
  });

  it('rejects invalid cart base prices rather than displaying a misleading total', () => {
    expect(() => calculateCartTotal([{ totalPrice: Number.NaN, services: [] }]))
      .toThrow('Cart item total price must be a finite number');
  });
});
