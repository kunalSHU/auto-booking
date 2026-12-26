import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import dayjs from 'dayjs';
import TimeSelection from './timeSelection';

describe('TimeSelection', () => {
  const renderForDate = (date: string) => render(
    <TimeSelection
      onBack={jest.fn()}
      nextToYourInformation={jest.fn()}
      selectedDate={date}
      selectedTime={null}
      setSelectedTime={jest.fn()}
      hideNavigation
    />
  );

  it('shows weekend daytime appointments after a weekend date is selected', () => {
    const weekend = dayjs().day(6).add(7, 'day');
    renderForDate(weekend.format('dddd, MMMM D, YYYY'));

    expect(screen.getByRole('button', { name: '11:00 AM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5:00 PM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '6:00 PM' })).toBeInTheDocument();
  });

  it('keeps weekday appointments in the available evening window', () => {
    const weekday = dayjs().day(1).add(7, 'day');
    renderForDate(weekday.format('dddd, MMMM D, YYYY'));

    expect(screen.queryByRole('button', { name: '11:00 AM' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '6:00 PM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '9:00 PM' })).toBeInTheDocument();
  });
});
