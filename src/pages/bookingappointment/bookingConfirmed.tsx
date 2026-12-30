import { Box, Button, Typography, Stack } from '@mui/material';
import React, { useCallback, useEffect, useState, useRef } from 'react';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import { CalendarIcon, CheckIcon, PinIcon } from './PocIcons';
import { publishEmailNotifcation, publishSmsNotifcation, setAppointmentInRedisCache } from '../../apiServer/api';

interface IProps {
    selectedDate: string | undefined;
    selectedTime: string | null;
    email: string;
    activeStep: number;
    phoneNumber: string;
    customerName: string;
    address: string;
    notes: string;
    addressType: 'Home' | 'Work' | 'Other';
    hasDetailingService?: boolean;
    powerAvailable: boolean;
    waterAvailable: boolean;
    resetStepper: () => void;
    selectedVehicle: any;
}

export interface IRedisCache {
    //{"phone": "123-456-7890", "time": "10:30 AM", "status": "pending", name: "kunal"}
    email: string;
    phone: string;
    time: string;
    status: string;
    date: string;
    name: string;
}

const EmailTemplates = {
    customerEmail: 'customerEmail',
    technicianEmail: 'technicianEmail',
    adminEmail: 'adminEmail'
};

const SmsTemplates = {
    customerConfirmationSms: 'customerConfirmationSms',
    adminSms: 'adminSms'
};

export interface ISMSNotification {
    date: string | undefined;
    time: string | null;
    toNumber: string;
    templateType: string;
    customerName?: string;
    vehicleYear?: string;
    vehicleMakeModel?: string;
    vehicleTrim?: string;
}

export interface IPii {
    toEmail: string;
    customerPhone: string;
    customerName: string;
}

export interface IEmailNotification {
    pii: IPii;
    templateType: string;
    date: string;
    time: string;
    serviceAddress?: { string: string } | null;
    notes?: { string: string } | null;
    vehicleYear?: { string: string } | null;
    vehicleMakeModel?: { string: string } | null;
    vehicleTrim?: { string: string } | null;
    estimatedPrice?: { string: string } | null;
}

    // Helper for the Section Cards
    const ReviewSection = ({ title, icon, children }: { title: string, icon: React.ReactNode, children: React.ReactNode }) => (
        <Box sx={{ 
            p: 2, 
            mb: 2, 
            borderRadius: '12px', 
            border: '1px solid #eee', 
            bgcolor: '#fff' 
        }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                <Box sx={{ display: 'flex', color: '#4a7c2c' }}>{icon}</Box>
                <Typography variant="caption" sx={{ fontWeight: 900, color: '#bdbdbd', letterSpacing: '1px' }}>
                    {title}
                </Typography>
            </Stack>
            {children}
        </Box>
    );

const BookingConfirmed: React.FC<IProps> = (props) => {
    const [isLoading, setIsLoading] = useState(true);
    const [existingAppointment, setExistingAppointment] = useState<any>({});
    const notificationSent = useRef(false);
    const [bookingExist, setBookingExist] = useState(false)

    const emailNotificationApiCall = useCallback(async (notification: IEmailNotification) => {
        await publishEmailNotifcation(notification);
        setIsLoading(false);
    }, []);

    const smsNotificationApiCall = useCallback(async (notification: ISMSNotification) => {
        await publishSmsNotifcation(notification);
        setIsLoading(false);
    }, []);

    const prepareEmailNotification = useCallback(() => {
        const appointmentNotes = [
            props.notes,
            `Service location type: ${props.addressType}`,
            props.hasDetailingService && props.addressType !== 'Other' ? `Power outlet available: ${props.powerAvailable ? 'Yes' : 'No'}` : '',
            props.hasDetailingService && props.addressType !== 'Other' ? `Water tap available: ${props.waterAvailable ? 'Yes' : 'No'}` : '',
        ].filter(Boolean).join('\n');
        const commonPayload = {
            pii: {
                toEmail: props.email,
                customerPhone: props.phoneNumber,
                customerName: props.customerName
            },
            date: props.selectedDate || '',
            time: props.selectedTime || '',
            serviceAddress: props.address ? { string: props.address } : null,
            notes: appointmentNotes ? { string: appointmentNotes } : null,
            vehicleYear: props.selectedVehicle?.year ? { string: String(props.selectedVehicle.year) } : null,
            vehicleMakeModel: props.selectedVehicle?.make && props.selectedVehicle?.model ? { string: `${props.selectedVehicle.make} ${props.selectedVehicle.model}` } : null,
            vehicleTrim: props.selectedVehicle?.trim ? { string: props.selectedVehicle.trim } : null,
            estimatedPrice: null
        };

        const customerNotification: IEmailNotification = {
            ...commonPayload,
            templateType: EmailTemplates.customerEmail,
        };
        const technicianNotification: IEmailNotification = {
            ...commonPayload,
            templateType: EmailTemplates.technicianEmail,
        };
        const adminNotification: IEmailNotification = {
            ...commonPayload,
            templateType: EmailTemplates.adminEmail,
        };

        emailNotificationApiCall(customerNotification);
        emailNotificationApiCall(technicianNotification);
        emailNotificationApiCall(adminNotification);
    }, [
        emailNotificationApiCall,
        props.email,
        props.phoneNumber,
        props.customerName,
        props.selectedDate,
        props.selectedTime,
        props.address,
        props.notes,
        props.addressType,
        props.hasDetailingService,
        props.powerAvailable,
        props.waterAvailable,
        props.selectedVehicle,
    ]);

    const prepareSmsNotifcation = useCallback(() => {
        const customerConfirmationSms: ISMSNotification = {
            toNumber: props.phoneNumber,
            date: props.selectedDate,
            time: props.selectedTime,
            templateType: SmsTemplates.customerConfirmationSms,
            customerName: props.customerName,
            vehicleYear: props.selectedVehicle?.year,
            vehicleMakeModel: props.selectedVehicle?.make && props.selectedVehicle?.model ? `${props.selectedVehicle.make} ${props.selectedVehicle.model}` : undefined,
            vehicleTrim: props.selectedVehicle?.trim
        };
        smsNotificationApiCall(customerConfirmationSms);
    }, [
        smsNotificationApiCall,
        props.phoneNumber,
        props.selectedDate,
        props.selectedTime,
        props.customerName,
        props.selectedVehicle,
    ]);
 
    const prepareRedisCacheData = useCallback(async () => {
        const appointment: IRedisCache = {
            email: props.email,
            phone: props.phoneNumber,
            date: props.selectedDate || '',
            time: props.selectedTime || '',
            name: props.customerName,
            status: 'pending'
        };
        return await setAppointmentInRedisCache(appointment);
    }, [props.email, props.phoneNumber, props.selectedDate, props.selectedTime, props.customerName]);

    useEffect(() => {
        if (notificationSent.current) return;
        notificationSent.current = true;

        const finalizeBooking = async () => {
            try {
                const res = await prepareRedisCacheData();
                const status = res.status ?? res.response?.status;
                if (Number(status) === 409) {
                    setBookingExist(true);
                    setIsLoading(false);
                    setExistingAppointment(res.response?.data?.data || {});
                    return;
                }
                setBookingExist(false);
                prepareEmailNotification();
                prepareSmsNotifcation();
            } catch (err) {
                console.error("Failed to book appointment:", err);
                setIsLoading(false);
            }
        };

        finalizeBooking();
    }, [prepareEmailNotification, prepareRedisCacheData, prepareSmsNotifcation]);

    if (isLoading) {
        return (
            <div className="confirm-loading">
                <div className="spinner-lg" aria-hidden="true" />
                <p>Finalizing your booking...</p>
            </div>
        );
    }

    if (!bookingExist) {
        return (
            <div className="confirm-state">
                <div className="confirm-icon success" aria-hidden="true"><CheckIcon /></div>
                <h2 className="confirm-title">Booking Confirmed!</h2>
                <p className="confirm-body">Your appointment has been scheduled. See you soon!</p>

                <div className="confirm-detail-box" aria-label="Booking details">
                    <div className="confirm-detail-row">
                        <span className="confirm-detail-icon"><CalendarIcon /></span>
                        <div>
                            <div className="confirm-detail-label">Date &amp; Time</div>
                            <div className="confirm-detail-value">{props.selectedDate} at {props.selectedTime}</div>
                        </div>
                    </div>
                    <div className="confirm-detail-row">
                        <span className="confirm-detail-icon"><PinIcon /></span>
                        <div>
                            <div className="confirm-detail-label">Service Location</div>
                            <div className="confirm-detail-value">{props.address || '—'}</div>
                        </div>
                    </div>
                </div>

                <p className="confirm-sms-note">
                    {props.email ? (
                        <>A confirmation will be sent by SMS to <strong>{props.phoneNumber}</strong> and by email to <strong>{props.email}</strong>.</>
                    ) : (
                        <>A confirmation will be sent by SMS to <strong>{props.phoneNumber}</strong>.</>
                    )}
                </p>

                <div className="confirm-contact">
                    Questions? Call us at <a href="tel:+16478784425">647-878-4425</a> or email <a href="mailto:autohub@autovivo.com">autohub@autovivo.com</a>
                </div>

                <div className="confirm-actions">
                    <button type="button" className="btn btn-primary btn-md" onClick={props.resetStepper}>
                        Book Again
                    </button>
                </div>
            </div>
        );
    }

    // Booking conflict — unchanged from the original design
    return (
        <Box sx={{ 
            minHeight: '540px', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center',
            textAlign: 'center',
            pt: 4
        }}>
            <Box sx={{ py: 6 }}>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#d32f2f', mb: 2 }}>Booking Conflict</Typography>
                <Typography sx={{ color: '#666' }}>An appointment is already active for <b>{props.email}</b>. Please reschedule or cancel the existing appointment below.</Typography>

                {/* Appointment Card */}
                <ReviewSection title="APPOINTMENT" icon={<EventAvailableIcon fontSize="small" />}>
                    <Typography sx={{ fontWeight: 800 }}>{existingAppointment.date}</Typography>
                    <Typography sx={{ fontWeight: 700, color: '#4a7c2c' }}>at {existingAppointment.time}</Typography>
                </ReviewSection>

            </Box>

            <Box sx={{ mt: 'auto', width: '100%', pt: 2 }}>
                <Button 
                    fullWidth 
                    variant="contained" 
                    onClick={props.resetStepper}
                    sx={{
                        textTransform: 'uppercase',
                        bgcolor: '#4a6b36', 
                        fontWeight: 700, 
                        fontSize: '0.85rem',
                        letterSpacing: '0.5px',
                        py: 1.5,
                        borderRadius: '6px',
                        boxShadow: 'none',
                        '&:hover': { bgcolor: '#3b542b', boxShadow: 'none' }
                    }}
                >
                    BACK TO MAIN PAGE
                </Button>
            </Box>
        </Box>
    );
};

export default BookingConfirmed;
