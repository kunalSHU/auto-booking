import React from 'react';
import { Field, Form, Formik } from 'formik';
import * as Yup from 'yup';
import { StepHeading, UserIcon } from './PocIcons';

interface IProps {
    onBack: () => void;
    nextToReviewBooking: () => void;
    userInformation: {
        fullName: string;
        email: string;
        phoneNumber: string;
        additionalNotes: string;
    };
    setUserInformation: (values: any) => void;
    // Add these two lines back to accept the props passed from the parent component
    selectedDate: string | undefined;
    selectedTime: string | null;
}

// Email is now optional to match the design
const validationSchema = Yup.object({
    fullName: Yup.string().required('Required'),
    phoneNumber: Yup.string().required('Required'),
    email: Yup.string().email('Invalid email').optional(),
});

const UserInformation: React.FC<IProps> = (props) => {
    return (
        <div>
            {/* 1. Header Section */}
            <StepHeading icon={<UserIcon />} title="Your Information" subtitle="We'll use this to confirm your appointment" />

            {/* 2. Form Section */}
            <Formik
                initialValues={{
                    fullName: props.userInformation.fullName,
                    email: props.userInformation.email,
                    phoneNumber: props.userInformation.phoneNumber,
                    additionalNotes: props.userInformation.additionalNotes,
                }}
                validationSchema={validationSchema}
                onSubmit={(values) => {
                    props.setUserInformation({ ...props.userInformation, ...values });
                    props.nextToReviewBooking();
                }}
            >
                {({ errors, touched }) => (
                    <Form noValidate>
                        <div className="form-stack">

                            {/* Full Name */}
                            <div className="form-group">
                                <label className="form-label" htmlFor="user-name">Full Name <span className="req">*</span></label>
                                <Field
                                    id="user-name"
                                    name="fullName"
                                    type="text"
                                    placeholder="John Smith"
                                    autoComplete="name"
                                    className={`form-input${touched.fullName && errors.fullName ? ' input-error' : ''}`}
                                />
                                {touched.fullName && errors.fullName && <span className="form-error">{errors.fullName}</span>}
                            </div>

                            {/* Phone Number */}
                            <div className="form-group">
                                <label className="form-label" htmlFor="user-phone">Phone Number <span className="req">*</span></label>
                                <Field
                                    id="user-phone"
                                    name="phoneNumber"
                                    type="tel"
                                    placeholder="647-555-0123"
                                    autoComplete="tel"
                                    className={`form-input${touched.phoneNumber && errors.phoneNumber ? ' input-error' : ''}`}
                                />
                                <span className="form-hint">Format: 647-555-0123 &mdash; we'll send SMS confirmation here</span>
                                {touched.phoneNumber && errors.phoneNumber && <span className="form-error">{errors.phoneNumber}</span>}
                            </div>

                            {/* Email Address */}
                            <div className="form-group">
                                <label className="form-label" htmlFor="user-email">Email Address <span className="opt">(Optional)</span></label>
                                <Field
                                    id="user-email"
                                    name="email"
                                    type="email"
                                    placeholder="john@example.com"
                                    autoComplete="email"
                                    className={`form-input${touched.email && errors.email ? ' input-error' : ''}`}
                                />
                                <span className="form-hint">If provided, we'll also send confirmation by email</span>
                                {touched.email && errors.email && <span className="form-error">{errors.email}</span>}
                            </div>

                            {/* Additional Notes */}
                            <div className="form-group">
                                <label className="form-label" htmlFor="user-notes">Additional Notes <span className="opt">(Optional)</span></label>
                                <Field
                                    as="textarea"
                                    id="user-notes"
                                    name="additionalNotes"
                                    rows={3}
                                    placeholder="e.g. Gate code is #1234, please call on arrival, vehicle is a 2021 Honda Civic..."
                                    className="form-input"
                                />
                            </div>
                        </div>

                        {/* 3. Actions Footer Area */}
                        <div className="step-actions">
                            <button type="button" className="btn btn-ghost btn-md" onClick={props.onBack}>
                                &#8592; Back
                            </button>
                            <div className="step-actions-right">
                                <button type="submit" className="btn btn-primary btn-md">
                                    Review Booking &#8594;
                                </button>
                            </div>
                        </div>
                    </Form>
                )}
            </Formik>
        </div>
    );
};

export default UserInformation;