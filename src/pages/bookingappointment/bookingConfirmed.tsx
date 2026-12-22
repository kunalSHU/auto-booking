import { Box, Button, Typography, Stack, Divider, CircularProgress } from '@mui/material';
import React, { useCallback, useEffect, useState, useRef } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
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
        const commonPayload = {
            pii: {
                toEmail: props.email,
                customerPhone: props.phoneNumber,
                customerName: props.customerName
            },
            date: props.selectedDate || '',
            time: props.selectedTime || '',
            serviceAddress: props.address ? { string: props.address } : null,
            notes: props.notes ? { string: props.notes } : null,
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
            <Box sx={{ minHeight: '540px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <CircularProgress sx={{ color: '#4a7c2c', mb: 2 }} />
                <Typography sx={{ fontWeight: 700, color: '#666' }}>Finalizing your booking...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ 
            minHeight: '540px', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center',
            textAlign: 'center',
            pt: 4
        }}>
            {/* SUCCESS ICON */}

            {!bookingExist ? (
                <>
                    <Box sx={{ 
                        bgcolor: '#e8f5e9', p: 3, borderRadius: '50%', mb: 3,
                        display: 'inline-flex', border: '2px solid #c8e6c9'
                    }}>
                        <CheckCircleIcon sx={{ color: '#4a7c2c', fontSize: '3.5rem' }} />
                    </Box>

                    <Box sx={{ bgcolor: '#2e7d32', color: '#fff', px: 2, py: 0.5, borderRadius: '20px', mb: 2 }}>
                        <Typography sx={{ fontSize: '0.7rem', fontWeight: 900, letterSpacing: '1px' }}>
                            BOOKING CONFIRMED
                        </Typography>
                    </Box>

                    <Typography sx={{ fontWeight: 800, fontSize: '1.75rem', fontFamily: 'serif', mb: 1 }}>
                        You're all set, {props.customerName.split(' ')[0]}!
                    </Typography>
                    
                    <Typography sx={{ color: '#888', mb: 4, maxWidth: '300px', mx: 'auto', fontSize: '0.9rem' }}>
                        Confirmation emails have been sent to <b>{props.email}</b>.
                    </Typography>

                    {/* SUMMARY BOX */}
                    <Box sx={{ width: '100%', bgcolor: '#f9f9f9', borderRadius: '16px', p: 3, mb: 4, border: '1px solid #eee' }}>
                        <Stack direction="row" justifyContent="space-around" divider={<Divider orientation="vertical" flexItem />}>
                            <Box>
                                <Typography variant="caption" sx={{ fontWeight: 900, color: '#bdbdbd', display: 'block' }}>DATE</Typography>
                                <Typography sx={{ fontWeight: 800 }}>{props.selectedDate}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" sx={{ fontWeight: 900, color: '#bdbdbd', display: 'block' }}>TIME</Typography>
                                <Typography sx={{ fontWeight: 800, color: '#4a7c2c' }}>{props.selectedTime}</Typography>
                            </Box>
                        </Stack>
                    </Box>
                </>
            ) : (
                <Box sx={{ py: 6 }}>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#d32f2f', mb: 2 }}>Booking Conflict</Typography>
                    <Typography sx={{ color: '#666' }}>An appointment is already active for <b>{props.email}</b>. Please reschedule or cancel the existing appointment below.</Typography>

                    {/* Appointment Card */}
                    <ReviewSection title="APPOINTMENT" icon={<EventAvailableIcon fontSize="small" />}>
                        <Typography sx={{ fontWeight: 800 }}>{existingAppointment.date}</Typography>
                        <Typography sx={{ fontWeight: 700, color: '#4a7c2c' }}>at {existingAppointment.time}</Typography>
                    </ReviewSection>

                </Box>
            )}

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
