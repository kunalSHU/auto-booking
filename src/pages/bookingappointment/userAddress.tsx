import React, { useEffect, useState } from 'react';
import { HomeIcon, PinIcon, StepHeading, WrenchIcon } from './PocIcons';
import { v4 as uuidv4 } from 'uuid';

interface IProps {
  handleBack: () => void;
  handleNext: () => void;
  selectedDate: string | undefined;
  userInformation: {
    fullName: string;
    email: string;
    phoneNumber: string;
    address: string;
    additionalNotes: string;
  }
  setUserInformation: (values: any) => void;
  addressType: 'Home' | 'Work' | 'Other';
  setAddressType: (value: 'Home' | 'Work' | 'Other') => void;
  hasDetailingService: boolean;
  powerAvailable: boolean;
  setPowerAvailable: (value: boolean) => void;
  waterAvailable: boolean;
  setWaterAvailable: (value: boolean) => void;
}

interface IAutocompleteSuggestion {
  name: string;       // e.g., "123 Main St"
  place_formatted?: string;      // e.g., "Toronto"
}


const UserAddress: React.FC<IProps> = (props) => {
  const REACT_APP_API_MAPS_TOKEN = process.env.REACT_APP_API_MAPS_TOKEN;
  const [suggestions, setSuggestions] = useState<{ name: string; place: string }[]>([]);
  const [queryAddress, setQueryAddress] = useState('');
  const [fullAddress, setFullAddress] = useState(props.userInformation.address);
  const [fullAddressDisabled, setFullAddressDisabled] = useState(props.addressType === 'Other');
  const [suggestionsError, setSuggestionsError] = useState('');
  const [sessionToken] = useState<string>(() => uuidv4());
  const locationOptions: Array<{
    id: IProps['addressType'];
    title: string;
    sub: string;
    icon: React.ReactNode;
  }> = [
    { id: 'Home', title: 'Home', sub: 'We come to your home address', icon: <HomeIcon /> },
    { id: 'Work', title: 'Work', sub: 'Office, parking lot, or another address', icon: <PinIcon /> },
    { id: 'Other', title: 'Drop off at AutoHub Shop', sub: '123 Road Dr. — bring your vehicle to us', icon: <WrenchIcon /> },
  ];

  useEffect(() => {

    const debounceFn = setTimeout(async () => {
      // If the query is empty, don't fetch. This also prevents a fetch
      // when we clear the query after selecting an address.
      if (!queryAddress.trim()) {
        setSuggestions([]);
        setSuggestionsError('');
        return;
      }
      if (!REACT_APP_API_MAPS_TOKEN) {
        setSuggestions([]);
        setSuggestionsError('Address search is unavailable. Enter the full address manually.');
        return;
      }
      try {
        const url = `https://api.mapbox.com/search/searchbox/v1/suggest?q=${encodeURIComponent(queryAddress)}&session_token=${sessionToken}&access_token=${REACT_APP_API_MAPS_TOKEN}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Address lookup failed with status ${response.status}`);
        const data = await response.json();
        const formattedSuggestions = Array.isArray(data.suggestions)
          ? data.suggestions.map((suggestion: IAutocompleteSuggestion) => ({
            name: suggestion.name,
            place: suggestion.place_formatted || '',
          }))
          : [];
        setSuggestions(formattedSuggestions);
        setSuggestionsError('');
      } catch (error) {
        console.error('Address lookup failed:', error);
        setSuggestions([]);
        setSuggestionsError('Address suggestions are unavailable. Enter the full address manually.');
      }
    }, 300); // setting debounce of 300ms so we don't hit rate limiter if the user spams the keyboard

    return () => clearTimeout(debounceFn);

  }, [queryAddress, sessionToken, REACT_APP_API_MAPS_TOKEN])

  const radioButtonClicked = (value: IProps['addressType']) => {
    const wasDropOff = props.addressType === 'Other';
    props.setAddressType(value);
    if (value === 'Other') {
      setFullAddressDisabled(true);
      setFullAddress('');
    } else {
      setFullAddressDisabled(false);
      if (wasDropOff) {
        setFullAddress('');
        setQueryAddress('');
      }
    }
  };

  const addressSelection = (e: any) => {
    setQueryAddress(e.target.value);
    setFullAddress(e.target.value); // Keep fullAddress in sync while typing
  }

  return (
    <div>
      {/* 1. Header Section */}
      <StepHeading icon={<PinIcon />} title="Where should we come to?" subtitle="Choose your service location" />

      {/* 2. Radio Options Section */}
      <div className="radio-group" role="radiogroup" aria-label="Service location type">
        {locationOptions.map((item) => {
            const isSelected = props.addressType === item.id;
          return (
            <label key={item.id} className={`radio-option${isSelected ? ' selected' : ''}`}>
              <input
                type="radio"
                name="locationType"
                value={item.id}
                checked={isSelected}
                onChange={() => radioButtonClicked(item.id)}
              />
              <div className="radio-option-body">
                <span className="radio-option-label">{item.icon}{item.title}</span>
                <span className="radio-option-sub">{item.sub}</span>
              </div>
            </label>
          );
        })}
      </div>

      {/* 3. Full Address Input */}
      <div className="form-group">
        <label className="form-label" htmlFor="full-address">Full Address <span className="req">*</span></label>
        <textarea
          id="full-address"
          className="form-input"
          rows={3}
          autoComplete="street-address"
          disabled={fullAddressDisabled}
          placeholder={fullAddressDisabled ? "Car Drop-Off - AutoHub Shop, 123 Road Dr." : "e.g. 456 Maple Ave, Toronto, ON M4B 1B4"}
          value={fullAddress || queryAddress}
          onChange={(e) => addressSelection(e)}
        />
        {suggestions.length > 0 && (
          <div className="suggestions">
            {suggestions.map((suggestion, index) => (
              <button
                type="button"
                key={index}
                className="suggestion"
                onClick={() => {
                  const newAddress = `${suggestion.name}, ${suggestion.place}`;
                  setFullAddress(newAddress); // Set the final address for display and submission
                  setQueryAddress('');      // Clear the search query to prevent re-fetching
                  setSuggestions([]);       // Hide suggestions dropdown
                }}
              >
                <div className="suggestion-name">{suggestion.name}</div>
                <div className="suggestion-place">{suggestion.place}</div>
              </button>
            ))}
          </div>
        )}
        {suggestionsError && <span className="form-error" role="status">{suggestionsError}</span>}
        <span className="form-hint">Enter your complete street address including city and postal code</span>
      </div>

      {props.hasDetailingService && props.addressType !== 'Other' && (
        <fieldset className="site-utilities" aria-labelledby="site-utilities-title">
          <legend id="site-utilities-title">Can you provide these on site?</legend>
          <p>Your answers help us prepare for your appointment.</p>
          <label className="site-utility-toggle">
            <span>
              <strong>Power outlet</strong>
              <small>Access to a standard electrical outlet</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label="Power outlet"
              checked={props.powerAvailable}
              onChange={event => props.setPowerAvailable(event.target.checked)}
            />
          </label>
          <label className="site-utility-toggle">
            <span>
              <strong>Water tap</strong>
              <small>Access to an outdoor water tap</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label="Water tap"
              checked={props.waterAvailable}
              onChange={event => props.setWaterAvailable(event.target.checked)}
            />
          </label>
        </fieldset>
      )}

      {/* 4. Shop notice */}
      {props.addressType === 'Other' && (
        <div className="shop-notice">
          &#x2139;&#xfe0f; &nbsp;By selecting this option you confirm you'll drop off your vehicle at our shop. Our team will contact you with drop-off instructions.
        </div>
      )}

      {/* 5. Footer Buttons */}
      <div className="step-actions">
        <button type="button" className="btn btn-ghost btn-md" onClick={props.handleBack}>
          &#8592; Back
        </button>
        <div className="step-actions-right">
          <button
            type="button"
            className="btn btn-primary btn-md"
            disabled={(props.addressType !== 'Other' && !fullAddress.trim())}
            onClick={() => {
              const finalAddr = props.addressType === 'Other' ? "Car Drop-Off - AutoHub Shop, 123 Road Dr." : fullAddress;
              props.setUserInformation({ ...props.userInformation, address: finalAddr }); 
              props.handleNext();
            }}
          >
            Continue &#8594;
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserAddress;