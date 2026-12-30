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
    setUserInformation: (values: any) => void;
    isResheduleOrCancel?: boolean;
    nextToBookingConfirmed: () => void;
    serviceName?: string;
    duration?: string;
    vehicleName?: string;
    addressType: 'Home' | 'Work' | 'Other';
    hasDetailingService: boolean;
    powerAvailable: boolean;
    waterAvailable: boolean;
}

const ReviewBooking: React.FC<IProps> = ({
    selectedDate,
    selectedTime,
    onBack,
    userInformation,
    setUserInformation,
    nextToBookingConfirmed,
    serviceName = 'Tires (Repair, Replacement & Flat Fix)',
    duration = '30 minutes',
    vehicleName = 'your vehicle',
    addressType,
    hasDetailingService,
    powerAvailable,
    waterAvailable,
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
                    <DetailField label="Vehicle" value={vehicleName} />
                    <DetailField label="Date" value={selectedDate} />
                    <DetailField label="Time" value={selectedTime || undefined} />
                </div>
            </ReviewSectionCard>

            <ReviewSectionCard title="Service Location" icon={<PinIcon />}>
                <div className="review-grid">
                    <DetailField label={`Address (${addressType})`} value={userInformation.address} />
                    {hasDetailingService && addressType !== 'Other' && (
                        <>
                            <DetailField label="Power outlet" value={powerAvailable ? 'Available' : 'Not available'} />
                            <DetailField label="Water tap" value={waterAvailable ? 'Available' : 'Not available'} />
                        </>
                    )}
                </div>
            </ReviewSectionCard>

            <ReviewSectionCard title="Your Information" icon={<UserIcon />}>
                <div className="review-grid">
                    <DetailField label="Name" value={userInformation.fullName} />
                    <DetailField label="Phone" value={userInformation.phoneNumber} />
                    <DetailField label="Email" value={userInformation.email} />
                </div>
            </ReviewSectionCard>

            <section className="pro-match-card" aria-labelledby="pro-match-title">
                <div className="pro-match-icon" aria-hidden="true">✓</div>
                <div className="pro-match-copy">
                    <div className="pro-match-eyebrow">Your Pro</div>
                    <h3 id="pro-match-title">We’ll find the right technician for you</h3>
                    <p>We’ll match a Pro to your vehicle, services, location, and appointment time.</p>
                </div>
                <span className="pro-match-status">Matched after confirmation</span>
                <div className="pro-note-field">
                    <label className="form-label" htmlFor="pro-note">Add a note for your Pro <span className="opt">(Optional)</span></label>
                    <textarea
                        id="pro-note"
                        className="form-input"
                        rows={3}
                        placeholder="Anything your Pro should know before arriving?"
                        value={userInformation.additionalNotes}
                        onChange={event => setUserInformation({
                            ...userInformation,
                            additionalNotes: event.target.value,
                        })}
                    />
                </div>
            </section>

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