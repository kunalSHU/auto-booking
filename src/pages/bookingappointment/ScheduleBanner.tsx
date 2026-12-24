import React from 'react';

interface ScheduleBannerProps {
  serviceName: string;
  vehicleName: string;
}

// Page header styled after the AutoVivo POC (autovivo-schedule.html .page-header).
// Styles live in src/styles/BookingAppointment.css under .avs-page-header.
const ScheduleBanner: React.FC<ScheduleBannerProps> = ({ serviceName, vehicleName }) => {
  return (
    <div className="avs-page-header">
      <div className="avs-page-header-inner">
        {/* Breadcrumb Navigation */}
        <nav className="avs-breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span className="avs-breadcrumb-sep" aria-hidden="true">/</span>
          <a href="/select-vehicle">Vehicle</a>
          <span className="avs-breadcrumb-sep" aria-hidden="true">/</span>
          <a href="/select-services">Services</a>
          <span className="avs-breadcrumb-sep" aria-hidden="true">/</span>
          <span className="avs-breadcrumb-current" aria-current="page">Schedule</span>
        </nav>

        {/* Eyebrow Header */}
        <span className="avs-page-eyebrow">Book Your Appointment</span>

        {/* Title */}
        <h1 className="avs-page-title">Schedule a <span>Service</span></h1>

        {/* Selected Service & Vehicle Summary */}
        <p className="avs-page-subtitle">
          You've selected: <strong>{serviceName}</strong> for your{' '}
          <strong>{vehicleName}</strong>. Now choose a date, location, and time.
        </p>
      </div>
    </div>
  );
};

export default ScheduleBanner;
