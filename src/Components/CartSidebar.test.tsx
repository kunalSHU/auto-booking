import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import CartSidebar from './CartSidebar';
import { CartItem, CartProvider } from '../context/CartContext';

const makeCartItem = (overrides: Partial<CartItem> = {}): CartItem => ({
  id: 'cart-item-1',
  vehicle: {
    vin: 'VIN123',
    make: 'Honda',
    model: 'Civic',
    trim: 'EX',
    year: '2019',
  },
  imageBase64: null,
  packageName: null,
  services: [
    { title: 'Oil Change', price: '$119', desc: 'Oil and filter change' },
    { title: 'General Service & Diagnosis', price: '$89', desc: 'Diagnostics' },
  ],
  totalPrice: 0,
  ...overrides,
});

const renderCart = (item: CartItem) => {
  localStorage.setItem('cart', JSON.stringify([item]));
  return render(
    <CartProvider>
      <CartSidebar isOpen onClose={jest.fn()} />
    </CartProvider>
  );
};

describe('CartSidebar service removal', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('removes only the selected service and updates the total', () => {
    renderCart(makeCartItem());

    fireEvent.click(screen.getByRole('button', { name: 'Remove Oil Change' }));

    expect(screen.queryByText('Oil Change')).not.toBeInTheDocument();
    expect(screen.getByText('General Service & Diagnosis')).toBeInTheDocument();
    expect(screen.getAllByText('$89.00')).toHaveLength(2);
  });

  it('removes the cart entry when its last standalone service is removed', () => {
    renderCart(makeCartItem({
      services: [{ title: 'Oil Change', price: '$119', desc: 'Oil and filter change' }],
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Remove Oil Change' }));

    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
  });

  it('keeps a package in the cart when removing its last individual service', () => {
    renderCart(makeCartItem({
      packageName: 'Silver',
      totalPrice: 159.95,
      services: [{ title: 'Oil Change', price: '$119', desc: 'Oil and filter change' }],
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Remove Oil Change' }));

    expect(screen.getByText('Silver')).toBeInTheDocument();
    expect(screen.getAllByText('$159.95')).toHaveLength(2);
  });
});
