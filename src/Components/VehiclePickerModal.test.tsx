import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import apiClient from '../apiServer/api';
import VehiclePickerModal from './VehiclePickerModal';

jest.mock('../apiServer/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedApiClient = apiClient as jest.Mocked<typeof apiClient>;

describe('VehiclePickerModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('searches by one query, previews selected paint, and adds the chosen car', async () => {
    mockedApiClient.get.mockResolvedValue({
      data: [{
        make: 'Honda',
        model: 'Civic',
        model_trim: 'Sport',
        model_year: 2020,
      }],
    } as never);
    mockedApiClient.post.mockResolvedValue({
      data: {
        vehicle: {
          make: 'Honda',
          model: 'Civic',
          trim: 'Sport',
          year: 2020,
          color: 'blue',
        },
        imageBase64: 'data:image/jpeg;base64,preview',
      },
    } as never);
    const onAddCar = jest.fn();

    render(<VehiclePickerModal isOpen onClose={jest.fn()} onAddCar={onAddCar} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '2020 Honda Civic' } });

    fireEvent.click(await screen.findByRole('button', { name: /2020 Honda Civic Sport/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Select Blue' }));

    await waitFor(() => {
      expect(mockedApiClient.post).toHaveBeenCalledWith('/api/vehicle/image', {
        make: 'Honda',
        model: 'Civic',
        trim: 'Sport',
        year: 2020,
        color: 'blue',
      });
    });
    expect(await screen.findByRole('img', { name: /2020 Honda Civic in blue/i })).toHaveAttribute(
      'src',
      'data:image/jpeg;base64,preview'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add Car' }));

    await waitFor(() => expect(mockedApiClient.post).toHaveBeenCalledWith('/api/vehicle', {
      make: 'Honda',
      model: 'Civic',
      trim: 'Sport',
      year: 2020,
      color: 'blue',
    }));
    expect(onAddCar).toHaveBeenCalledWith({
      vin: '',
      make: 'Honda',
      model: 'Civic',
      trim: 'Sport',
      year: '2020',
      color: 'blue',
    }, 'data:image/jpeg;base64,preview');
  });
});
