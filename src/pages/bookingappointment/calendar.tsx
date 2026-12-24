import React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { Dayjs } from 'dayjs';
import DateInformation from './dateInformation';
import { CalendarIcon, StepHeading } from './PocIcons';

// Restyles MUI's DateCalendar to match the POC calendar grid
// (7 square cells, 4px gap, rounded 8px, green selected state, dot under today).
const calendarSx = {
    width: '100%',
    maxWidth: 'none',
    height: 'auto',
    maxHeight: 'none',
    overflow: 'visible',
    fontFamily: "'DM Sans', sans-serif",
    '& .MuiDateCalendar-viewTransitionContainer, & .MuiPickersFadeTransitionGroup-root': {
        overflow: 'visible',
    },
    '& .MuiDayCalendar-root, & .MuiDayCalendar-monthContainer': {
        width: '100%',
    },
    '& .MuiDayCalendar-slideTransition': {
        width: '100%',
        minHeight: 0,
        overflow: 'visible',
    },
    '& .MuiDayCalendar-monthContainer': {
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    '& .MuiDayCalendar-header': {
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: '4px',
        pb: '8px',
    },
    '& .MuiDayCalendar-weekDayLabel': {
        width: 'auto',
        height: 'auto',
        m: 0,
        fontFamily: "'Montserrat', sans-serif",
        fontSize: '10px',
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: '#66665F',
    },
    '& .MuiDayCalendar-weekContainer': {
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: '4px',
        m: 0,
    },
    '& .MuiPickersDay-root, & .MuiPickersDay-hiddenDaySpacingFiller': {
        width: '100%',
        height: 'auto',
        aspectRatio: '1',
        m: 0,
    },
    '& .MuiPickersDay-root': {
        borderRadius: '8px',
        border: '1px solid transparent',
        fontFamily: "'DM Sans', sans-serif",
        fontSize: '0.875rem',
        fontWeight: 500,
        color: '#3D3D3A',
        position: 'relative',
        transition: 'all 150ms',
        '&:hover': {
            bgcolor: '#EFEFEB',
            borderColor: '#E0E0DA',
            color: '#0A0A08',
        },
        '&:focus': { bgcolor: 'transparent' },
        '&.Mui-disabled:not(.Mui-selected)': {
            color: '#E0E0DA',
        },
        '&.MuiPickersDay-today': {
            border: '1px solid transparent',
            color: '#4A7C10',
            '&::after': {
                content: '""',
                position: 'absolute',
                bottom: '4px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '4px',
                height: '4px',
                borderRadius: '50%',
                bgcolor: '#4A7C10',
                opacity: 0.7,
            },
        },
        '&.Mui-selected, &.Mui-selected:hover, &.Mui-selected:focus': {
            bgcolor: '#4A7C10',
            color: '#fff',
            borderColor: '#4A7C10',
            fontWeight: 700,
            boxShadow: '0 0 0 3px rgba(74,124,16,0.25)',
        },
        '&.Mui-selected::after': { bgcolor: '#fff' },
    },
};

interface CalendarProps {
    onNext: () => void;
    value: Dayjs | null;
    setValue: (value: Dayjs | null) => void;
    hideContinueButton?: boolean;
}

const Calendar: React.FC<CalendarProps> = ({ onNext, value, setValue, hideContinueButton }) => {
    const isDateSelected = !!value;

    return (
        <div>
            <StepHeading icon={<CalendarIcon />} title="Select a Date & Time" subtitle="Choose when you'd like your service" />

            <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DateCalendar
                    disablePast
                    fixedWeekNumber={6}
                    reduceAnimations
                    dayOfWeekFormatter={(day) => day.format('ddd')}
                    value={value}
                    onChange={(newValue) => {
                        setValue(newValue);
                    }}
                    slots={{
                        calendarHeader: (props) => (
                            <div className="calendar-nav">
                                <button type="button" className="cal-nav-btn" aria-label="Previous month" onClick={() => props.onMonthChange(props.currentMonth.subtract(1, 'month'))}>
                                    &#8249;
                                </button>
                                <span className="calendar-month" aria-live="polite">
                                    {props.currentMonth.format('MMMM YYYY')}
                                </span>
                                <button type="button" className="cal-nav-btn" aria-label="Next month" onClick={() => props.onMonthChange(props.currentMonth.add(1, 'month'))}>
                                    &#8250;
                                </button>
                            </div>
                        ),
                    }}
                    sx={calendarSx}
                />
            </LocalizationProvider>

            {isDateSelected && <DateInformation selectedDate={value} />}

            {!hideContinueButton && (
                <div className="step-actions">
                    <div className="step-actions-right">
                        <button type="button" className="btn btn-primary btn-md" disabled={!value} onClick={onNext}>
                            Continue &#8594;
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Calendar;