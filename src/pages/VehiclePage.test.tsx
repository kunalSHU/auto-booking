import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import VehiclePage from './VehiclePage';
import { CartProvider } from '../context/CartContext';
import apiClient from '../apiServer/api';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}), { virtual: true });

jest.mock('../apiServer/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('VehiclePage vehicle search', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    jest.clearAllMocks();
    mockNavigate.mockClear();
  });

  it('selects a matching vehicle from one text search and continues', async () => {
    (apiClient.get as jest.Mock).mockResolvedValue({
      data: [{
        year: 2020,
        make: 'Toyota',
        model: 'Camry',
        model_trim: 'SE',
        model_year: 2020,
      }],
    });
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: {
        vehicle: { make: 'Toyota', model: 'Camry', trim: 'SE', year: 2020 },
        imageBase64: null,
      },
    });

    render(
      <CartProvider>
        <VehiclePage />
      </CartProvider>
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'What do you drive?' }), {
      target: { value: '2020 Toyota Camry' },
    });

    fireEvent.click(await screen.findByRole('option', { name: /2020 Toyota Camry SE/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Scarborough/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next: Service/ }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/select-services', expect.objectContaining({
      state: expect.objectContaining({
        vehicle: expect.objectContaining({ make: 'Toyota', model: 'Camry', trim: 'SE', year: '2020' }),
      }),
    })));
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/api/vehicle/search', {
      params: { q: '2020 Toyota Camry' },
    }));
  });
});
