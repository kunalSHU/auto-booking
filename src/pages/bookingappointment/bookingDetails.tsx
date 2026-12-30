import React, { useEffect, useState } from 'react';
import { Collapse, useMediaQuery, useTheme } from '@mui/material';
import { ChevronDownIcon, ClipboardIcon, LockIcon } from './PocIcons';

interface BookingDetailsProps {
  serviceName: string;
  duration?: string;
  location?: string | null;
  selectedDate?: string | null;
  selectedTime?: string | null;
  selectedContact?: string | null;
  locationType?: 'Home' | 'Work' | 'Other';
  hasDetailingService?: boolean;
  powerAvailable?: boolean;
  waterAvailable?: boolean;
}

const BookingDetails: React.FC<BookingDetailsProps> = ({
  serviceName,
  duration = "30 min",
  location = null,
  selectedDate = null,
  selectedTime = null,
  selectedContact = null,
  locationType,
  hasDetailingService = false,
  powerAvailable,
  waterAvailable,
}) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [expanded, setExpanded] = useState(false);

  // Automatically keep expanded on desktop
  useEffect(() => {
    console.log('isDesktop:', isDesktop);
    if (isDesktop) {
      setExpanded(true);
    }
  }, [isDesktop]);

  const toggleExpand = () => {
    if (!isDesktop) {
      setExpanded((prev) => !prev);
    }
  };

  const summaryItems = [
    { label: 'Date', value: selectedDate, placeholder: 'Not selected yet' },
    { label: 'Time', value: selectedTime, placeholder: 'Not selected yet' },
    { label: 'Location', value: location, placeholder: 'Not entered yet' },
    ...(locationType ? [{ label: 'Service type', value: locationType, placeholder: 'Not selected yet' }] : []),
    ...(hasDetailingService && locationType && locationType !== 'Other' ? [
      { label: 'Power outlet', value: powerAvailable ? 'Available' : 'Not available', placeholder: '' },
      { label: 'Water tap', value: waterAvailable ? 'Available' : 'Not available', placeholder: '' },
    ] : []),
    { label: 'Contact', value: selectedContact, placeholder: 'Not entered yet' },
  ];

  useEffect(() => {
    console.log(location);
  }, [location]);

  return (
    <aside
      className={`summary-sidebar ${expanded ? 'expanded' : 'collapsed'}`}
      aria-label="Booking summary"
    >
      {/* 1. Clickable Header with Icon and Title */}
      <div
        className={`summary-sidebar-header${isDesktop ? '' : ' collapsible'}`}
        onClick={toggleExpand}
      >
        <div>
          <div className="summary-sidebar-title"><ClipboardIcon />Your Booking</div>
          {!isDesktop && <div className="summary-collapsed-hint">Tap to view details</div>}
        </div>

        {/* Dropdown Toggle Icon on Mobile */}
        {!isDesktop && <ChevronDownIcon className="summary-toggle-chevron" />}
      </div>

      {/* Collapsible Content Section */}
      <Collapse in={expanded} timeout="auto">
        <div className="summary-sidebar-body">
          {/* 2. Service and Duration */}
          <div className="summary-service-name">{serviceName}</div>
          <div className="summary-service-meta">
            &#8987; {duration} {location ? `. ${location}` : ''}
          </div>

          <div className="summary-divider" />

          {/* 3. Booking Details List */}
          {summaryItems.map((item) => (
            <div key={item.label} className="summary-row">
              <div className="summary-row-label">{item.label}</div>
              <div className={`summary-row-value${item.value ? '' : ' empty'}`}>
                {item.value || item.placeholder}
              </div>
            </div>
          ))}

          <div className="summary-divider" />

          {/* 4. Secure Note */}
          <div className="summary-secure">
            <LockIcon /> Your information is secure and will only be used for this appointment.
          </div>
        </div>
      </Collapse>
    </aside>
  );
};

export default BookingDetails;