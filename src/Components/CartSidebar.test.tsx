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

const renderCart = (item: CartItem, onCheckout = jest.fn()) => {
  localStorage.setItem('cart', JSON.stringify([item]));
  return render(
    <CartProvider>
      <CartSidebar isOpen onClose={jest.fn()} onCheckout={onCheckout} />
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

  it('continues to scheduling from the cart', () => {
    const onCheckout = jest.fn();
    renderCart(makeCartItem(), onCheckout);

    fireEvent.click(screen.getByRole('button', { name: 'Next: Schedule' }));

    expect(onCheckout).toHaveBeenCalledTimes(1);
  });

  it('shows the vehicle image when it is stored on another item for the same vehicle', () => {
    const itemWithoutImage = makeCartItem({ imageBase64: null });
    const itemWithImage = makeCartItem({
      id: 'cart-item-2',
      imageBase64: 'data:image/jpeg;base64,vehicle',
      services: [{ title: 'Tire Rotation', price: '$39', desc: 'Rotate tires' }],
    });
    localStorage.setItem('cart', JSON.stringify([itemWithoutImage, itemWithImage]));

    render(
      <CartProvider>
        <CartSidebar isOpen onClose={jest.fn()} />
      </CartProvider>
    );

    expect(screen.getByRole('img', { name: '2019 Honda Civic' })).toHaveAttribute(
      'src',
      'data:image/jpeg;base64,vehicle'
    );
  });

  it('positions the panel between the sticky page header and footer', () => {
    const page = document.createElement('div');
    page.className = 'vehicle-page-container';
    const header = document.createElement('nav');
    header.className = 'nav';
    const footer = document.createElement('div');
    footer.className = 'continue-bar';
    page.append(header, footer);
    document.body.appendChild(page);

    jest.spyOn(header, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, width: 0, height: 72, top: 0, right: 0, bottom: 72, left: 0, toJSON: () => ({}),
    });
    jest.spyOn(footer, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: window.innerHeight - 64,
      width: 0,
      height: 64,
      top: window.innerHeight - 64,
      right: 0,
      bottom: window.innerHeight,
      left: 0,
      toJSON: () => ({}),
    });

    const { unmount } = renderCart(makeCartItem());
    try {
      const panel = document.querySelector<HTMLElement>('.cart-sidebar');
      expect(panel?.style.getPropertyValue('--cart-panel-top')).toBe('72px');
      expect(panel?.style.getPropertyValue('--cart-panel-bottom')).toBe('64px');
    } finally {
      unmount();
      page.remove();
    }
  });
});
