import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import UserAddress from './userAddress';

jest.mock('uuid', () => ({ v4: () => 'test-address-session' }));

describe('UserAddress booking stage', () => {
  it('records the address, home/work choice, and on-site utilities before continuing', () => {
    const setUserInformation = jest.fn();
    const setAddressType = jest.fn();
    const setPowerAvailable = jest.fn();
    const setWaterAvailable = jest.fn();
    const handleNext = jest.fn();

    render(
      <UserAddress
        handleBack={jest.fn()}
        handleNext={handleNext}
        selectedDate={undefined}
        userInformation={{
          fullName: '',
          email: '',
          phoneNumber: '',
          address: '',
          additionalNotes: '',
        }}
        setUserInformation={setUserInformation}
        addressType="Home"
        setAddressType={setAddressType}
        hasDetailingService
        powerAvailable={false}
        setPowerAvailable={setPowerAvailable}
        waterAvailable={false}
        setWaterAvailable={setWaterAvailable}
      />
    );

    fireEvent.click(screen.getByRole('radio', { name: /Work/ }));
    fireEvent.change(screen.getByLabelText(/Full Address/), {
      target: { value: 'Steeles Avenue, Halton Hills, ON, Canada' },
    });
    fireEvent.click(screen.getByRole('switch', { name: 'Power outlet' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Water tap' }));

    expect(setAddressType).toHaveBeenCalledWith('Work');
    expect(setPowerAvailable).toHaveBeenCalledWith(true);
    expect(setWaterAvailable).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));

    expect(setUserInformation).toHaveBeenCalledWith(expect.objectContaining({
      address: 'Steeles Avenue, Halton Hills, ON, Canada',
    }));
    expect(handleNext).toHaveBeenCalledTimes(1);
  });

  it('hides site utilities when no detailing service is selected', () => {
    render(
      <UserAddress
        handleBack={jest.fn()}
        handleNext={jest.fn()}
        selectedDate={undefined}
        userInformation={{
          fullName: '',
          email: '',
          phoneNumber: '',
          address: '',
          additionalNotes: '',
        }}
        setUserInformation={jest.fn()}
        addressType="Home"
        setAddressType={jest.fn()}
        hasDetailingService={false}
        powerAvailable={false}
        setPowerAvailable={jest.fn()}
        waterAvailable={false}
        setWaterAvailable={jest.fn()}
      />
    );

    expect(screen.queryByRole('switch', { name: 'Power outlet' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Water tap' })).not.toBeInTheDocument();
  });
});
