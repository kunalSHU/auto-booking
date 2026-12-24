import React from 'react';
import { Dayjs } from 'dayjs';
import { ClockIcon } from './PocIcons';

interface DateInformationProps {
    selectedDate: Dayjs | null;
}

const DateInformation: React.FC<DateInformationProps> = ({ selectedDate }) => {
    if (!selectedDate) return null;

    const checkIsWeekend = () => {
        const dayOfWeek = selectedDate.day();
        return dayOfWeek === 0 || dayOfWeek === 6;
    };

    const isWeekend = checkIsWeekend();

    return (
        <div className="date-info">
            <div>
                <div className="date-info-label">Selected Date</div>
                <div className="date-info-value">{selectedDate.format('dddd, MMMM D, YYYY')}</div>
            </div>

            {/* Operating Hours Pill Badge */}
            <div className="date-hours-badge">
                <ClockIcon />
                {!isWeekend
                    ? 'Weekday: 10:00 AM – 9:30 PM'
                    : 'Weekend: 11:00 AM – 9:00 PM'}
            </div>
        </div>
    );
};

export default DateInformation;