import React, { useEffect, useState } from 'react';
import { Button } from '@mui/material';
import Calendar from './bookingappointment/calendar';
import AppHeader from '../Components/AppHeader';
import { Dayjs } from 'dayjs';
import UserAddress from './bookingappointment/userAddress';
import TimeSelection from './bookingappointment/timeSelection';
import ReviewBooking from './bookingappointment/reviewBooking';
import BookingConfirmed from './bookingappointment/bookingConfirmed';
import UserInformation from './bookingappointment/userInformation';
import AppointmentSummary from './bookingappointment/appointmentSummary';
import AppFooter from '../Components/AppFooter';
import BookingDetails from './bookingappointment/bookingDetails';
import ScheduleBanner from './bookingappointment/ScheduleBanner'; // Adjust path as needed
import VehicleInfoCard from './bookingappointment/VehicleInfoCard';
import { Navigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import '../styles/BookingAppointment.css';

const steps = ['Location', 'Date & Time', 'Details', 'Review', 'Done'];

// Card header copy, taken from the POC (STEP_TITLES / STEP_SUBS)
const stepTitles = [
    'Step 1 of 5 — Service Location',
    'Step 2 of 5 — Select a Date & Time',
    'Step 3 of 5 — Your Information',
    'Step 4 of 5 — Review Booking',
    'Booking Complete',
];
const stepSubtitles = [
    'Where should we come to?',
    'Choose an available date and time',
    'A few quick details to confirm your booking',
    'Check everything looks right before confirming',
    '',
];

const BookingAppointment: React.FC = () => {
    const { items: cartItems } = useCart();
    const [activeStep, setActiveStep] = useState(0);
    const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
    const [addressType, setAddressType] = useState<'Home' | 'Work' | 'Other'>('Home');
    const [powerAvailable, setPowerAvailable] = useState(false);
    const [waterAvailable, setWaterAvailable] = useState(false);
    const [userInformation, setUserInformation] = useState({
        fullName: '', email: '', phoneNumber: '', additionalNotes: '', address: ''
    });
    const [isViewingSummary, setIsViewingSummary] = useState(false);
    const handleNext = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setActiveStep((prev) => prev + 1);
    };
    const handleBack = () => { 
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setActiveStep((prev) => prev - 1);
    };
    const handleDateChange = (date: Dayjs | null) => {
        if (!date?.isSame(selectedDate, 'day')) setSelectedTime(null);
        setSelectedDate(date);
    };

    const resetStepper = () => {
        setActiveStep(0);
        setSelectedDate(null);
        setUserInformation({ fullName: '', email: '', phoneNumber: '', additionalNotes: '', address: '' });
        setSelectedTime(null);
        setAddressType('Home');
        setPowerAvailable(false);
        setWaterAvailable(false);
    };

    const storedVehicle = sessionStorage.getItem('autovivo_vehicle');
    const currentVehicleKey = selectedVehicle
        ? selectedVehicle.vin || `${selectedVehicle.make}-${selectedVehicle.model}-${selectedVehicle.year}`
        : '';
    const selectedVehicleCartItem = cartItems.find((item) => {
        const itemVehicleKey = item.vehicle.vin || `${item.vehicle.make}-${item.vehicle.model}-${item.vehicle.year}`;
        return currentVehicleKey !== '' && itemVehicleKey === currentVehicleKey;
    });
    const selectedServices = [
        ...(selectedVehicleCartItem?.packageName ? [`${selectedVehicleCartItem.packageName} Package`] : []),
        ...(selectedVehicleCartItem?.services || []).map((service) => service.title),
    ];
    const hasDetailingService = (selectedVehicleCartItem?.services || []).some((service) =>
        service.category?.toLowerCase().includes('detail') ||
        /\bdetail(?:ing)?\b/i.test(service.title)
    );
    const selectedVehicleImage = selectedVehicleCartItem?.imageBase64 || selectedVehicle?.imageBase64 || null;
    const serviceSummary = selectedServices.length > 0 ? selectedServices.join(', ') : 'No services selected';
    const vehicleName = selectedVehicle
        ? [selectedVehicle.year, selectedVehicle.make, selectedVehicle.model]
            .filter(Boolean)
            .join(' ')
        : 'your vehicle';

    useEffect(() => {
        console.log('Stored vehicle from sessionStorage:', storedVehicle);
        if (storedVehicle) {
            const selectedVehicle: string = JSON.parse(storedVehicle);
            setSelectedVehicle(selectedVehicle);
        }   
    }, [storedVehicle]);

    useEffect(() => {
        if (!hasDetailingService) {
            setPowerAvailable(false);
            setWaterAvailable(false);
        }
    }, [hasDetailingService]);

    // // Require a selected vehicle before the appointment flow.
    if (!storedVehicle || storedVehicle === "") {
        console.log('No vehicle found in sessionStorage. Redirecting to home page.');
        return <Navigate to="/select-vehicle" replace />;
    }

    return (
        <>
            <AppHeader />

            {/* New Schedule Service Banner Header */}
            {!isViewingSummary && (
                <ScheduleBanner
                    serviceName={serviceSummary}
                    vehicleName={vehicleName}
                />
            )}
            <main className={`avs schedule-page${isViewingSummary ? ' no-sidebar' : ''}`}>
                {/* Vehicle Info Card + Main Step Form Card */}
                <div className="schedule-main-col">
                    {/* Vehicle Info Card */}
                    {!isViewingSummary && (
                        <VehicleInfoCard year={selectedVehicle?.year} make={selectedVehicle?.make} model={selectedVehicle?.model} trim={selectedVehicle?.trim} color={selectedVehicle?.color} imageBase64={selectedVehicleImage} />
                    )}

                    {/* Main Step Form Card */}
                    <div className="booking-card">
                        {/* Header Section */}
                        <div className="booking-card-header">
                            <div>
                                <div className="booking-card-title">
                                    {isViewingSummary ? 'Manage Appointment' : stepTitles[activeStep]}
                                </div>
                                {!isViewingSummary && stepSubtitles[activeStep] && (
                                    <div className="booking-card-subtitle">{stepSubtitles[activeStep]}</div>
                                )}
                                {!isViewingSummary && (
                                    <Button
                                        size="small"
                                        onClick={() => {setIsViewingSummary(true); /*navigate('/manage-appointment');*/}}
                                        sx={{
                                            color: '#4a7c2c',
                                            fontWeight: 700,
                                            p: 0,
                                            minWidth: 0,
                                            mt: 0.5,
                                            textTransform: 'none',
                                            fontSize: '0.8rem',
                                            '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' }
                                        }}
                                    >
                                        View or Cancel existing appointments
                                    </Button>
                                )}
                            </div>

                            {/* Progress stepper (POC loading-bar style) */}
                            {!isViewingSummary && (
                                <div
                                    className="stepper"
                                    role="progressbar"
                                    aria-valuenow={activeStep + 1}
                                    aria-valuemin={1}
                                    aria-valuemax={steps.length}
                                    aria-label={`Booking progress: Step ${activeStep + 1} of ${steps.length}`}
                                >
                                    <div className="stepper-track-wrap">
                                        <div className="stepper-track">
                                            <div className="stepper-fill" style={{ width: `${(activeStep / (steps.length - 1)) * 100}%` }} />
                                        </div>
                                        <div className="stepper-dots">
                                            {steps.map((label, index) => (
                                                <span
                                                    key={label}
                                                    aria-hidden="true"
                                                    className={`stepper-dot${index === activeStep ? ' active' : index < activeStep ? ' done' : ''}`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                    <div className="stepper-labels">
                                        {steps.map((label, index) => (
                                            <span
                                                key={label}
                                                className={`step-label${index === activeStep ? ' active' : index < activeStep ? ' done' : ''}`}
                                            >
                                                {label}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Content Body */}
                        <div className="booking-card-body">
                            {isViewingSummary ? (
                                <AppointmentSummary onBack={() => { setIsViewingSummary(false); resetStepper(); }} />
                            ) : (
                                <div className="step-panel" key={activeStep}>
                                    {activeStep === 0 && (
                                        <UserAddress
                                            handleBack={handleBack}
                                            userInformation={userInformation}
                                            setUserInformation={setUserInformation}
                                            handleNext={handleNext}
                                            selectedDate={selectedDate?.format('dddd, MMMM D, YYYY')}
                                            addressType={addressType}
                                            setAddressType={setAddressType}
                                            hasDetailingService={hasDetailingService}
                                            powerAvailable={powerAvailable}
                                            setPowerAvailable={setPowerAvailable}
                                            waterAvailable={waterAvailable}
                                            setWaterAvailable={setWaterAvailable}
                                        />
                                    )}
                                    {activeStep === 1 && (
                                        <>
                                            {/* Calendar View */}
                                            <Calendar onNext={handleNext} value={selectedDate} setValue={handleDateChange} hideContinueButton />

                                            {/* Time Selection Section */}
                                            {selectedDate && (
                                                <div className="time-disclosure">
                                                    <TimeSelection
                                                        onBack={handleBack}
                                                        nextToYourInformation={handleNext}
                                                        selectedTime={selectedTime}
                                                        setSelectedTime={setSelectedTime}
                                                        selectedDate={selectedDate?.format('dddd, MMMM D, YYYY')}
                                                        hideNavigation
                                                    />
                                                </div>
                                            )}

                                            {/* Continue Action Button */}
                                            <div className="step-actions">
                                                <div className="step-actions-right">
                                                    <button
                                                        type="button"
                                                        className="btn btn-primary btn-md"
                                                        disabled={!selectedDate || !selectedTime}
                                                        onClick={handleNext}
                                                    >
                                                        Continue &#8594;
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                    {activeStep === 2 && <UserInformation nextToReviewBooking={handleNext} onBack={handleBack} userInformation={userInformation} setUserInformation={setUserInformation} selectedDate={selectedDate?.format('dddd, MMMM D, YYYY')} selectedTime={selectedTime} />}
                                    {activeStep === 3 && (
                                        <ReviewBooking
                                            onBack={handleBack}
                                            nextToBookingConfirmed={handleNext}
                                            userInformation={userInformation}
                                            setUserInformation={setUserInformation}
                                            selectedDate={selectedDate?.format('dddd, MMMM D, YYYY')}
                                            selectedTime={selectedTime}
                                            addressType={addressType}
                                            hasDetailingService={hasDetailingService}
                                            powerAvailable={powerAvailable}
                                            waterAvailable={waterAvailable}
                                            serviceName={serviceSummary}
                                            vehicleName={vehicleName}
                                        />
                                    )}
                                    {activeStep === 4 && <BookingConfirmed activeStep={activeStep} resetStepper={resetStepper} selectedDate={selectedDate?.format('dddd, MMMM D, YYYY')} notes={userInformation.additionalNotes} selectedTime={selectedTime} email={userInformation.email} address={userInformation.address} phoneNumber={userInformation.phoneNumber} customerName={userInformation.fullName} selectedVehicle={selectedVehicle} addressType={addressType} hasDetailingService={hasDetailingService} powerAvailable={powerAvailable} waterAvailable={waterAvailable} />}
                                </div>
                            )}
                        </div>
                    </div>
                </div> {/* end Vehicle Info Card + Main Step Form wrapper */}

                {/* Booking Details Side/Bottom Card */}
                {!isViewingSummary && (
                    <div className="schedule-side-col">
                        <BookingDetails
                            serviceName={serviceSummary}
                            selectedDate={selectedDate?.format('MMM D, YYYY')}
                            selectedTime={selectedTime}
                            selectedContact={userInformation.email}
                            location={userInformation.address}
                            locationType={addressType}
                            hasDetailingService={hasDetailingService}
                            powerAvailable={powerAvailable}
                            waterAvailable={waterAvailable}
                        />
                    </div>
                )}
            </main>
            <AppFooter />
        </>
    );
};

export default BookingAppointment;