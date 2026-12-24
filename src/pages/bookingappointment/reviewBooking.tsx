import React from 'react';
import { CalendarIcon, ClipboardIcon, PinIcon, StepHeading, UserIcon } from './PocIcons';

interface IProps {
    selectedDate: string | undefined;
    selectedTime: string | null;
    onBack: () => void;
    userInformation: {
        fullName: string;
        email: string;
        phoneNumber: string;
        additionalNotes: string;
        address: string;
    };
    isResheduleOrCancel?: boolean;
    nextToBookingConfirmed: () => void;
    serviceName?: string;
    duration?: string;
}

const ReviewBooking: React.FC<IProps> = ({
    selectedDate,
    selectedTime,
    onBack,
    userInformation,
    nextToBookingConfirmed,
    serviceName = 'Tires (Repair, Replacement & Flat Fix)',
    duration = '30 minutes'
}) => {

    // Helper: POC review block (tinted card with green uppercase title)
    const ReviewSectionCard = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
        <div className="review-block">
            <div className="review-block-title">{icon} {title}</div>
            {children}
        </div>
    );

    // Helper for key-value grid items with light sub-label
    const DetailField = ({ label, value }: { label: string; value?: string }) => (
        <div>
            <div className="review-item-label">{label}</div>
            <div className="review-item-value">{value || '—'}</div>
        </div>
    );

    return (
        <div>
            {/* 1. Header Section */}
            <StepHeading icon={<ClipboardIcon />} title="Review Your Booking" subtitle="Confirm all details before we lock it in" />

            {/* 2. Review Content Cards */}
            <ReviewSectionCard title="Appointment" icon={<CalendarIcon />}>
                <div className="review-grid">
                    <DetailField label="Service" value={serviceName} />
                    <DetailField label="Duration" value={duration} />
                    <DetailField label="Date" value={selectedDate} />
                    <DetailField label="Time" value={selectedTime || undefined} />
                </div>
            </ReviewSectionCard>

            <ReviewSectionCard title="Service Location" icon={<PinIcon />}>
                <DetailField label="Address (Home)" value={userInformation.address} />
            </ReviewSectionCard>

            <ReviewSectionCard title="Your Information" icon={<UserIcon />}>
                <div className="review-grid">
                    <DetailField label="Name" value={userInformation.fullName} />
                    <DetailField label="Phone" value={userInformation.phoneNumber} />
                    <DetailField label="Email" value={userInformation.email} />
                    <DetailField label="Notes" value={userInformation.additionalNotes} />
                </div>
            </ReviewSectionCard>

            {/* 3. Notification Banner */}
            <div className="alert alert-info">
                <span className="alert-icon">&#x2139;&#xfe0f;</span>
                <span>Please review all details above. Once confirmed, a booking notification will be sent by SMS (and email if provided).</span>
            </div>

            {/* 4. Footer Buttons */}
            <div className="step-actions">
                <button type="button" className="btn btn-ghost btn-md" onClick={onBack}>
                    &#8592; Back to Edit
                </button>
                <div className="step-actions-right">
                    <button type="button" className="btn btn-primary btn-md" onClick={nextToBookingConfirmed}>
                        Confirm Booking
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ReviewBooking;