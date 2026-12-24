import React from 'react';

// Inline SVG icons copied from the AutoVivo POC (autovivo-schedule.html).
// They inherit color from `currentColor` and size from font-size (1em).

const Svg: React.FC<{ strokeWidth?: number; children: React.ReactNode }> = ({ strokeWidth = 2, children }) => (
    <svg
        className="ico"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        {children}
    </svg>
);

export const CalendarIcon = () => (
    <Svg><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></Svg>
);

export const ClockIcon = () => (
    <Svg><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Svg>
);

export const PinIcon = () => (
    <Svg><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></Svg>
);

export const HomeIcon = () => (
    <Svg><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z" /></Svg>
);

export const WrenchIcon = () => (
    <Svg><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></Svg>
);

export const UserIcon = () => (
    <Svg><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Svg>
);

export const ClipboardIcon = () => (
    <Svg><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h6" /></Svg>
);

export const WarningIcon = () => (
    <Svg><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z" /><path d="M12 9v4M12 17h.01" /></Svg>
);

export const CheckIcon = () => (
    <Svg strokeWidth={3}><path d="M20 6 9 17l-5-5" /></Svg>
);

export const LockIcon = () => (
    <Svg><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Svg>
);

export const ChevronDownIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 6l4 4 4-4" />
    </svg>
);

/** POC step heading: green icon tile + title + subtitle */
export const StepHeading: React.FC<{ icon: React.ReactNode; title: string; subtitle?: React.ReactNode }> = ({ icon, title, subtitle }) => (
    <div className="step-heading">
        <div className="step-heading-icon" aria-hidden="true">{icon}</div>
        <div className="step-heading-text">
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
        </div>
    </div>
);
