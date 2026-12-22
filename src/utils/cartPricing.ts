export interface PriceRange {
  min: number;
  max: number;
}

export interface EstimatedCartTotal extends PriceRange {
  quoteCount: number;
}

interface PriceableCartItem {
  totalPrice: number;
  services: Array<{ price: string }>;
}

export function parsePriceRange(price: string): PriceRange | null {
  const amounts = price.match(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?/g);
  if (!amounts?.length) return null;

  const values = amounts.map(amount => Number(amount.replace(/,/g, '')));
  if (!values.every(Number.isFinite)) return null;

  return {
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

export function calculateCartTotal(items: PriceableCartItem[]): EstimatedCartTotal {
  const total: EstimatedCartTotal = { min: 0, max: 0, quoteCount: 0 };

  items.forEach(item => {
    const basePrice = item.totalPrice;
    if (!Number.isFinite(basePrice)) {
      throw new Error('Cart item total price must be a finite number');
    }

    total.min += basePrice;
    total.max += basePrice;

    item.services.forEach(service => {
      const range = parsePriceRange(service.price);
      if (range) {
        total.min += range.min;
        total.max += range.max;
      } else {
        total.quoteCount += 1;
      }
    });
  });

  return total;
}

export function formatCartTotal(total: EstimatedCartTotal): string {
  if (total.quoteCount > 0 && total.min === 0 && total.max === 0) {
    return 'Quoted at service';
  }

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-CA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const hasRange = Math.round(total.min * 100) !== Math.round(total.max * 100);
  const amount = hasRange
    ? `${formatCurrency(total.min)}–${formatCurrency(total.max)}`
    : formatCurrency(total.min);

  if (total.quoteCount === 0) return amount;
  return `${amount} + ${total.quoteCount} quote${total.quoteCount === 1 ? '' : 's'}`;
}

export function getCartSelectionCount(items: Array<{ packageName: string | null; services: unknown[] }>): number {
  return items.reduce((count, item) => count + (item.packageName ? 1 : 0) + item.services.length, 0);
}
