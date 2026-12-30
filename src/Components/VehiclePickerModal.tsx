import React, { useEffect, useState } from 'react';
import apiClient from '../apiServer/api';
import '../styles/VehiclePickerModal.css';

interface VehicleOption {
  make: string;
  model: string;
  model_trim: string;
  model_year: number;
}

export interface SelectedVehicle {
  vin: string;
  make: string;
  model: string;
  trim: string;
  year: string;
  color: string;
}

interface VehicleLookupResponse {
  vehicle: {
    vin?: string;
    make: string;
    model: string;
    trim: string;
    year: string | number;
    color?: string;
  };
  imageBase64: string | null;
}

interface VehicleImageResponse {
  imageBase64: string | null;
}

interface VehiclePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCar: (vehicle: SelectedVehicle, imageBase64: string | null) => void;
}

const PAINT_COLORS = [
  { value: 'white', label: 'White', hex: '#f2f2ef' },
  { value: 'black', label: 'Black', hex: '#242625' },
  { value: 'silver', label: 'Silver', hex: '#b8bec1' },
  { value: 'gray', label: 'Gray', hex: '#73797d' },
  { value: 'blue', label: 'Blue', hex: '#315f91' },
  { value: 'red', label: 'Red', hex: '#b83238' },
];

const VehiclePickerModal: React.FC<VehiclePickerModalProps> = ({ isOpen, onClose, onAddCar }) => {
  const [query, setQuery] = useState('');
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleOption | null>(null);
  const [selectedColor, setSelectedColor] = useState('white');
  const [step, setStep] = useState<'search' | 'color'>('search');
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;

    setQuery('');
    setVehicles([]);
    setSelectedVehicle(null);
    setSelectedColor('white');
    setStep('search');
    setError('');
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!isOpen || step !== 'search' || trimmedQuery.length < 2) {
      setVehicles([]);
      setSearching(false);
      setError('');
      return undefined;
    }

    let active = true;
    setSearching(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const response = await apiClient.get<VehicleOption[]>('/api/vehicle/search', {
          params: { q: trimmedQuery },
        });
        if (!Array.isArray(response.data)) {
          throw new Error('Vehicle search response did not contain a result list');
        }
        if (active) setVehicles(response.data);
      } catch (searchError) {
        console.error('Vehicle search failed:', searchError);
        if (active) {
          setVehicles([]);
          setError('Vehicle search is temporarily unavailable. Please try again.');
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOpen, query, step]);

  useEffect(() => {
    if (!selectedVehicle || step !== 'color') return undefined;

    let active = true;
    setPreviewFailed(false);
    setPreviewImage(null);
    apiClient.post<VehicleImageResponse>('/api/vehicle/image', {
      make: selectedVehicle.make,
      model: selectedVehicle.model,
      trim: selectedVehicle.model_trim,
      year: selectedVehicle.model_year,
      color: selectedColor,
    }).then(response => {
      if (!response.data || typeof response.data.imageBase64 !== 'string') {
        throw new Error('Vehicle image response did not contain an image');
      }
      if (active) setPreviewImage(response.data.imageBase64);
    }).catch(previewError => {
      console.error('Vehicle preview image failed:', previewError);
      if (active) setPreviewFailed(true);
    });

    return () => {
      active = false;
    };
  }, [selectedVehicle, selectedColor, step]);

  const handleAddCar = async () => {
    if (!selectedVehicle) return;

    setAdding(true);
    setError('');
    try {
      const response = await apiClient.post<VehicleLookupResponse>('/api/vehicle', {
        make: selectedVehicle.make,
        model: selectedVehicle.model,
        trim: selectedVehicle.model_trim,
        year: selectedVehicle.model_year,
        color: selectedColor,
      });
      const result = response.data;
      if (!result?.vehicle) {
        throw new Error('Vehicle lookup response did not contain vehicle details');
      }

      onAddCar({
        vin: result.vehicle.vin || '',
        make: result.vehicle.make,
        model: result.vehicle.model,
        trim: result.vehicle.trim,
        year: String(result.vehicle.year),
        color: result.vehicle.color || selectedColor,
      }, result.imageBase64);
    } catch (addError) {
      console.error('Adding selected vehicle failed:', addError);
      setError('We couldn’t add this vehicle right now. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="vehicle-picker-backdrop" onMouseDown={onClose}>
      <section
        className="vehicle-picker-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vehicle-picker-title"
        onMouseDown={event => event.stopPropagation()}
      >
        <header className="vehicle-picker-header">
          <div>
            <span className="vehicle-picker-eyebrow">Book your service</span>
            <h2 id="vehicle-picker-title">{step === 'search' ? 'What do you drive?' : 'Choose your vehicle color'}</h2>
          </div>
          <button className="vehicle-picker-close" type="button" onClick={onClose} aria-label="Close vehicle picker">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          </button>
        </header>

        {step === 'search' ? (
          <div className="vehicle-picker-search-stage">
            <label className="vehicle-picker-search-label" htmlFor="vehicle-picker-search">Search by year, make, model, or trim</label>
            <div className="vehicle-picker-search-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                autoFocus
                id="vehicle-picker-search"
                type="search"
                role="searchbox"
                placeholder="e.g. 2020 Honda Civic"
                value={query}
                onChange={event => setQuery(event.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="vehicle-picker-results" aria-live="polite">
              {searching && <p className="vehicle-picker-message">Searching vehicles…</p>}
              {!searching && query.trim().length >= 2 && vehicles.length === 0 && !error && (
                <p className="vehicle-picker-message">No matching vehicles found. Try a year, make, and model.</p>
              )}
              {error && <p className="vehicle-picker-error" role="alert">{error}</p>}
              {vehicles.map((option, index) => {
                const label = `${option.model_year} ${option.make} ${option.model} ${option.model_trim}`.trim();
                return (
                  <button
                    className="vehicle-picker-result"
                    type="button"
                    key={`${label}-${index}`}
                    onClick={() => {
                      setSelectedVehicle(option);
                      setSelectedColor('white');
                      setStep('color');
                    }}
                  >
                    <span className="vehicle-picker-result-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m3 13 1.6-4.3A2.5 2.5 0 0 1 7 7h10a2.5 2.5 0 0 1 2.4 1.7L21 13v5h-2v-2H5v2H3z" />
                        <path d="M5 13h14M7 16h.01M17 16h.01" />
                      </svg>
                    </span>
                    <span className="vehicle-picker-result-label">
                      <strong>{label}</strong>
                      <small>Select vehicle</small>
                    </span>
                    <svg className="vehicle-picker-result-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                );
              })}
            </div>
            <p className="vehicle-picker-footnote">We’ll use your vehicle to show accurate service options and pricing.</p>
          </div>
        ) : selectedVehicle ? (
          <div className="vehicle-picker-color-stage">
            <div className="vehicle-picker-preview">
              {!previewImage || previewFailed ? (
                <div
                  className="vehicle-picker-preview-fallback"
                  aria-label={previewFailed ? 'Vehicle preview unavailable' : 'Loading vehicle preview'}
                >
                  <svg viewBox="0 0 120 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m9 40 6-17a7 7 0 0 1 7-5h67a7 7 0 0 1 7 5l6 17v12H9z" />
                    <path d="M18 37h84M28 52a8 8 0 1 0 16 0m32 0a8 8 0 1 0 16 0" />
                  </svg>
                </div>
              ) : (
                <img
                  src={previewImage}
                  alt={`${selectedVehicle.model_year} ${selectedVehicle.make} ${selectedVehicle.model} in ${selectedColor}`}
                  onError={() => {
                    if (previewImage) setPreviewFailed(true);
                  }}
                />
              )}
            </div>
            <div className="vehicle-picker-color-details">
              <div className="vehicle-picker-selected-car">
                <div>
                  <span className="vehicle-picker-eyebrow">Selected vehicle</span>
                  <h3>{selectedVehicle.model_year} {selectedVehicle.make} {selectedVehicle.model}</h3>
                  <p>{selectedVehicle.model_trim}</p>
                </div>
                <button className="vehicle-picker-change" type="button" onClick={() => setStep('search')}>Change</button>
              </div>
              <fieldset className="vehicle-picker-colors">
                <legend>Choose a color <span>{PAINT_COLORS.find(color => color.value === selectedColor)?.label}</span></legend>
                <div className="vehicle-picker-swatches">
                  {PAINT_COLORS.map(color => (
                    <button
                      type="button"
                      key={color.value}
                      className={`vehicle-picker-swatch${selectedColor === color.value ? ' selected' : ''}`}
                      style={{ '--swatch-color': color.hex } as React.CSSProperties}
                      aria-label={`Select ${color.label}`}
                      aria-pressed={selectedColor === color.value}
                      onClick={() => setSelectedColor(color.value)}
                    />
                  ))}
                </div>
              </fieldset>
              <p className="vehicle-picker-live-note">
                <span aria-hidden="true" /> Preview updates as you choose a color
              </p>
            </div>
            {error && <p className="vehicle-picker-error vehicle-picker-add-error" role="alert">{error}</p>}
            <div className="vehicle-picker-actions">
              <button className="vehicle-picker-back" type="button" onClick={() => setStep('search')} disabled={adding}>Back</button>
              <button className="vehicle-picker-add" type="button" onClick={handleAddCar} disabled={adding}>
                {adding ? 'Adding car…' : 'Add Car'}
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
};

export default VehiclePickerModal;
