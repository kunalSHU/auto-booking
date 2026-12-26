import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import apiClient from '../apiServer/api';
import { CartProvider } from '../context/CartContext';
import ServiceSelectionPage from './ServiceSelectionPage';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  Navigate: () => null,
  useLocation: () => ({
    state: {
      vehicle: {
        vin: '',
        make: 'Honda',
        model: 'Civic',
        trim: 'Sport',
        year: '2020',
        color: 'blue',
      },
      imageBase64: null,
    },
  }),
  useNavigate: () => mockNavigate,
}), { virtual: true });

jest.mock('../apiServer/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('ServiceSelectionPage package selection', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    jest.clearAllMocks();
    mockNavigate.mockClear();
    (apiClient.get as jest.Mock).mockResolvedValue({ data: { services: [] } });
  });

  it('updates the summary with the selected package and continues to scheduling', async () => {
    render(
      <CartProvider>
        <ServiceSelectionPage />
      </CartProvider>
    );

    fireEvent.click(await screen.findByRole('radio', { name: /Gold Package/ }));

    expect(await screen.findAllByText('Gold Maintenance Package')).toHaveLength(2);
    expect(screen.getByText('Blue')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(mockNavigate).toHaveBeenCalledWith('/booking-appointment');
  });

  it('clears an already selected package when clicked again', async () => {
    render(
      <CartProvider>
        <ServiceSelectionPage />
      </CartProvider>
    );

    const bronzePackage = await screen.findByRole('radio', { name: /Bronze Package/ });
    fireEvent.click(bronzePackage);
    expect(bronzePackage).toBeChecked();

    fireEvent.click(bronzePackage);

    expect(bronzePackage).not.toBeChecked();
    expect(screen.getByText('Choose a package or add an individual service to continue.')).toBeInTheDocument();
  });
});
