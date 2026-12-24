import React from 'react';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import dayjs, { Dayjs } from 'dayjs';
import { ClockIcon, StepHeading, WarningIcon } from './PocIcons';

dayjs.extend(customParseFormat);

interface ITimeSelectionProps {
    onBack: () => void;
    selectedDate: string | undefined;
    nextToYourInformation: () => void;
    setSelectedTime: (time: string | null) => void;
    selectedTime: string | null;
    hideNavigation?: boolean;
}

const TimeSelection: React.FC<ITimeSelectionProps> = (props) => {

    const formatDate = (): Dayjs | undefined => {
        if (!props.selectedDate) return undefined;

        const format = "dddd, MMMM D, YYYY";
        const cleanString = props.selectedDate.replace(/\u00a0/g, ' ').trim();
        const dateAsDayjs = dayjs(cleanString, format);

        if (dateAsDayjs.isValid()) {
            return dateAsDayjs;
        } else {
            const parts = cleanString.split(', ');
            if (parts.length > 1) {
                const dateWithoutDay = parts.slice(1).join(', ');
                const fallbackDate = dayjs(dateWithoutDay, "MMMM D, YYYY");
                
                if (fallbackDate.isValid()) {
                    return fallbackDate;
                }
            }
        }
        return undefined;
    };

    // Helper to determine if a slot should be disabled
    const isSlotDisabled = (timeStr: string) => {
        const parsedDate = formatDate();
        if (!parsedDate) return false;

        const now = dayjs();
        const format = "h:mm A";
        const slotTime = dayjs(timeStr, format);
        
        if (!slotTime.isValid()) return false;

        const slotDateTime = parsedDate.hour(slotTime.hour()).minute(slotTime.minute());
        
        // Disable if time slot is in the past or less than 2 hours from now
        return slotDateTime.isBefore(now) || slotDateTime.diff(now, 'hour') < 2;
    };

    const sections = [
        {
            label: 'Evening',
            times: [
                { time: '6:00 PM', disabled: isSlotDisabled('6:00 PM') },
                { time: '6:30 PM', disabled: isSlotDisabled('6:30 PM') },
                { time: '7:00 PM', disabled: isSlotDisabled('7:00 PM') },
                { time: '7:30 PM', disabled: isSlotDisabled('7:30 PM') },
                { time: '8:00 PM', disabled: isSlotDisabled('8:00 PM') },
                { time: '8:30 PM', disabled: isSlotDisabled('8:30 PM') },
                { time: '9:00 PM', disabled: isSlotDisabled('9:00 PM') },
            ]
        }
    ];

    return (
        <div>
            {/* 1. Header Section */}
            <StepHeading icon={<ClockIcon />} title="Select a Time" subtitle="Weekday hours: 10:00 AM – 9:30 PM" />

            {/* 2. Warning Notice Banner */}
            <div className="weekday-notice" role="note">
                <WarningIcon />
                <span>Weekday slots between 10:00 AM and 5:30 PM are temporarily unavailable. Evening and weekend slots are open.</span>
            </div>

            {/* 3. Time Sections */}
            {sections.map((section) => (
                <div key={section.label} className="time-section">
                    <div className="time-section-header">
                        <span className="time-section-label">{section.label}</span>
                        <div className="time-section-line" />
                    </div>
                    <div className="time-grid">
                        {section.times.map((time) => {
                            const isSelected = props.selectedTime === time.time;
                            return (
                                <button
                                    type="button"
                                    key={time.time}
                                    disabled={time.disabled}
                                    aria-pressed={isSelected}
                                    className={`time-slot${isSelected ? ' selected' : ''}`}
                                    onClick={() => props.setSelectedTime(time.time)}
                                >
                                    {time.time}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}

            {/* 4. Footer Buttons */}
            {!props.hideNavigation && (
                <div className="step-actions">
                    <button type="button" className="btn btn-ghost btn-md" onClick={props.onBack}>
                        &#8592; Back
                    </button>
                    <div className="step-actions-right">
                        <button
                            type="button"
                            className="btn btn-primary btn-md"
                            disabled={!props.selectedTime}
                            onClick={props.nextToYourInformation}
                        >
                            Continue &#8594;
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TimeSelection;