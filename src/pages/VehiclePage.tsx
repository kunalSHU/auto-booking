import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from '../context/CartContext';
import '../styles/VehiclePage.css';
import AppFooter from "../Components/AppFooter";
import apiClient from "../apiServer/api";
import { getCartSelectionCount } from '../utils/cartPricing';

interface VehicleOption {
    make: string;
    model: string | null;
    model_trim: string | null;
    model_year: number;
}

interface VehiclePageProps {
    onCartClick?: () => void;
}

interface VehicleFormData {
    vin: string;
    make: string;
    model: string;
    trim: string;
    year: string;
    location: string;
}

interface VehicleLookupResponse {
    vehicle: {
        vin?: string;
        make: string;
        model: string;
        trim: string;
        year: string | number;
    };
    imageBase64: string | null;
}

interface VehicleLookupEntry {
    signature: string;
    promise: Promise<VehicleLookupResponse>;
    result?: VehicleLookupResponse;
}

const LOCATIONS = [
    { id: 'loc-scarborough', name: 'Scarborough', tag: 'Same-day available' },
    { id: 'loc-pickering', name: 'Pickering', tag: 'Same-day available' },
    { id: 'loc-ajax', name: 'Ajax', tag: 'Same-day available' },
];

const getVehicleSignature = (vehicle: VehicleFormData) =>
    [vehicle.vin, vehicle.year, vehicle.make, vehicle.model, vehicle.trim].join('|');

const requestVehicleDetails = (vehicle: VehicleFormData) =>
    apiClient.post<VehicleLookupResponse>('/api/vehicle', vehicle).then(response => response.data);

const VehiclePage: React.FC<VehiclePageProps> = ({ onCartClick }) => {
    const navigate = useNavigate();
    const { items } = useCart();

    // Form State
    const [vehicleData, setVehicleData] = useState<VehicleFormData>({
        vin: "",
        make: "",
        model: "",
        trim: "",
        year: "",
        location: "",
    });
    const vehicleLookupRef = useRef<VehicleLookupEntry | null>(null);
    const [vehicleImage, setVehicleImage] = useState<{ signature: string; value: string | null } | null>(null);

    // To prevent clearing fields when auto-filling from VIN
    const isAutoFilling = React.useRef(false);

    // UI State
    const [vehicleEntryMode, setVehicleEntryMode] = useState<'ymm' | 'vin'>(() =>
        new URLSearchParams(window.location.search).get('id') === 'vin' ? 'vin' : 'ymm'
    );
    const [isVinTooltipOpen, setIsVinTooltipOpen] = useState(false);
    const [isCartDismissed, setIsCartDismissed] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isDecoding, setIsDecoding] = useState(false);
    const [decodeResult, setDecodeResult] = useState<'success' | 'partial' | 'unrecognized' | 'none'>('none');

    // Data State
    const [years, setYears] = useState<number[]>([]);
    const [makes, setMakes] = useState<VehicleOption[]>([]);
    const [models, setModels] = useState<VehicleOption[]>([]);
    const [trims, setTrims] = useState<VehicleOption[]>([]);

    const [loadingYears, setLoadingYears] = useState(false);
    const [loadingMakes, setLoadingMakes] = useState(false);
    const [loadingModels, setLoadingModels] = useState(false);
    const [loadingTrims, setLoadingTrims] = useState(false);

    const isVehicleComplete = Boolean(
        vehicleData.year &&
        vehicleData.make &&
        vehicleData.model &&
        !loadingTrims &&
        (trims.length === 0 || vehicleData.trim)
    );
    const vehicleSignature = getVehicleSignature(vehicleData);
    const selectedVehicleImage = vehicleImage?.signature === vehicleSignature ? vehicleImage.value : null;

    useEffect(() => {
        let active = true;
        const fetchYears = async () => {
            setLoadingYears(true);
            try {
                const response = await apiClient.get<number[]>('/api/vehicle');
                if (active) setYears(response.data);
            } catch (error) {
                console.error("Error fetching vehicle years:", error);
                if (active) setYears([]);
            } finally {
                if (active) setLoadingYears(false);
            }
        };
        fetchYears();
        return () => { active = false; };
    }, []);

    // Fetch Makes when Year changes
    useEffect(() => {
        if (!vehicleData.year) {
            setMakes([]); setModels([]); setTrims([]);
            return;
        }
        const fetchMakes = async () => {
            setLoadingMakes(true);
            try {
                const response = await apiClient.get<VehicleOption[]>(`/api/vehicle?year=${vehicleData.year}`);
                setMakes(response.data);

                if (!isAutoFilling.current) {
                    setModels([]); setTrims([]);
                    setVehicleData((prev) => ({ ...prev, make: "", model: "", trim: "" }));
                }
            } catch (error) {
                console.error("Error fetching makes:", error);
                setMakes([]);
            }
            finally { setLoadingMakes(false); }
        };
        fetchMakes();
    }, [vehicleData.year]);

    // Fetch Models when Make changes
    useEffect(() => {
        if (!vehicleData.year || !vehicleData.make) {
            setModels([]); setTrims([]);
            return;
        }
        const fetchModels = async () => {
            setLoadingModels(true);
            try {
                const response = await apiClient.get<VehicleOption[]>(
                    `/api/vehicle?year=${vehicleData.year}&make=${encodeURIComponent(vehicleData.make)}`
                );
                setModels(response.data);

                if (!isAutoFilling.current) {
                    setTrims([]);
                    setVehicleData((prev) => ({ ...prev, model: "", trim: "" }));
                }
            } catch (error) {
                console.error("Error fetching models:", error);
                setModels([]);
            }
            finally { setLoadingModels(false); }
        };
        fetchModels();
    }, [vehicleData.year, vehicleData.make]);

    // Fetch Trims when Model changes
    useEffect(() => {
        if (!vehicleData.year || !vehicleData.make || !vehicleData.model) {
            setTrims([]);
            return;
        }
        const fetchTrims = async () => {
            setLoadingTrims(true);
            try {
                const response = await apiClient.get<VehicleOption[]>(
                    `/api/vehicle?year=${vehicleData.year}&make=${encodeURIComponent(vehicleData.make)}&model=${encodeURIComponent(vehicleData.model)}`
                );
                const data = response.data;
                setTrims(Array.isArray(data) ? data : [data]);

                if (!isAutoFilling.current) {
                    setVehicleData((prev) => ({ ...prev, trim: "" }));
                }
            } catch (error) {
                console.error("Error fetching trims:", error);
                setTrims([]);
            }
            finally { setLoadingTrims(false); }
        };
        fetchTrims();
    }, [vehicleData.year, vehicleData.make, vehicleData.model]);

    useEffect(() => {
        if (
            !isVehicleComplete ||
            loadingYears ||
            loadingMakes ||
            loadingModels ||
            loadingTrims ||
            !vehicleData.trim
        ) return undefined;

        const signature = getVehicleSignature(vehicleData);
        const existingLookup = vehicleLookupRef.current;
        if (existingLookup?.signature === signature) {
            if (existingLookup.result) {
                setVehicleImage({ signature, value: existingLookup.result.imageBase64 });
            }
            return undefined;
        }

        let active = true;
        const lookup: VehicleLookupEntry = {
            signature,
            promise: requestVehicleDetails(vehicleData),
        };
        vehicleLookupRef.current = lookup;

        lookup.promise.then(result => {
            lookup.result = result;
            if (active && vehicleLookupRef.current === lookup) {
                setVehicleImage({ signature, value: result.imageBase64 });
            }
        }).catch(error => {
            console.error('Error fetching selected vehicle image:', error);
            if (active && vehicleLookupRef.current === lookup) {
                vehicleLookupRef.current = null;
                setVehicleImage({ signature, value: null });
            }
        });

        return () => {
            active = false;
        };
    }, [
        isVehicleComplete,
        loadingYears,
        loadingMakes,
        loadingModels,
        loadingTrims,
        vehicleData,
    ]);

    const handleInputChange = (field: string, value: string) => {
        isAutoFilling.current = false;
        setVehicleData((prev) => ({ ...prev, [field]: value }));
        if (field === 'vin') {
            setDecodeResult('none');
        }
    };

    const handleVehicleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        const nextMode = vehicleEntryMode === 'ymm' ? 'vin' : 'ymm';
        setVehicleEntryMode(nextMode);
        event.currentTarget.parentElement
            ?.querySelector<HTMLButtonElement>(`[data-id-tab="${nextMode}"]`)
            ?.focus();
    };

    const handleDecodeVin = async () => {
        if (vehicleData.vin.length !== 17) return;

        setIsDecoding(true);
        setDecodeResult('none');
        isAutoFilling.current = true;

        try {
            const response = await apiClient.post<VehicleLookupResponse>('/api/vehicle', { vin: vehicleData.vin });
            const result = response.data;

            if (result.vehicle) {
                const { make, model, year, trim } = result.vehicle;
                const updatedVehicleData = {
                    ...vehicleData,
                    make: make || vehicleData.make,
                    model: model || vehicleData.model,
                    year: year?.toString() || vehicleData.year,
                    trim: trim || vehicleData.trim,
                };
                setVehicleData(updatedVehicleData);
                const signature = getVehicleSignature(updatedVehicleData);
                const lookup: VehicleLookupEntry = {
                    signature,
                    promise: Promise.resolve(result),
                    result,
                };
                vehicleLookupRef.current = lookup;
                setVehicleImage({ signature, value: result.imageBase64 });

                if (make && model && year && trim) {
                    setDecodeResult('success');
                } else if (make || year) {
                    setDecodeResult('partial');
                } else {
                    setDecodeResult('unrecognized');
                }
            } else {
                setDecodeResult('unrecognized');
            }
        } catch (error) {
            console.error('Error decoding VIN:', error);
            isAutoFilling.current = false;
            setDecodeResult('unrecognized');
        } finally {
            setIsDecoding(false);
            // We keep isAutoFilling.current = true for a short bit so effects can run
            setTimeout(() => { isAutoFilling.current = false; }, 1000);
        }
    };

    const handleContinue = async () => {
        const signature = getVehicleSignature(vehicleData);
        try {
            setIsLoading(true);
            let lookup = vehicleLookupRef.current;
            if (!lookup || lookup.signature !== signature) {
                lookup = {
                    signature,
                    promise: requestVehicleDetails(vehicleData),
                };
                vehicleLookupRef.current = lookup;
            }
            const result = await lookup.promise;
            lookup.result = result;
            setVehicleImage({ signature, value: result.imageBase64 });
            const selectedVehicle = {
                ...result.vehicle,
                vin: result.vehicle.vin || vehicleData.vin,
                year: String(result.vehicle.year || vehicleData.year),
                location: vehicleData.location,
            };

            // Save location to session storage as per template logic
            sessionStorage.setItem('autovivo_vehicle', JSON.stringify({
                ...vehicleData,
                location: vehicleData.location,
                imageBase64: result.imageBase64,
            }));

            navigate('/select-services', {
                state: {
                    vehicle: selectedVehicle,
                    imageBase64: result.imageBase64,
                }
            });
        } catch (error) {
            console.error('Error submitting vehicle data:', error);
            if (vehicleLookupRef.current?.signature === signature) {
                vehicleLookupRef.current = null;
            }
            setIsLoading(false);
        }
    };

    const isFormComplete = isVehicleComplete && Boolean(vehicleData.location);

    const totalCartItems = getCartSelectionCount(items);

    return (
        <div className="vehicle-page-container">
            {/* NAVIGATION */}
            <nav className="nav" role="navigation" aria-label="Booking navigation">
                <a href="/" className="nav-logo" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
                    <img className="nav-logo-img" src="/autovivo/logo-web.webp" alt="AutoVivo" />
                </a>
                <a href="/" className="nav-back" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M10 3L5 8l5 5"/>
                    </svg>
                    Back to Home
                </a>
            </nav>

            {/* PROGRESS STEPPER */}
            <div className="booking-progress" role="navigation" aria-label="Booking steps">
                <div className="progress-inner">
                    <div className="progress-step active" aria-current="step">
                        <div className="step-bubble" aria-hidden="true">1</div>
                        <div className="step-info">
                            <span className="step-name">Vehicle</span>
                            <span className="step-desc">Make, model & location</span>
                        </div>
                    </div>
                    <div className="progress-line" aria-hidden="true"></div>
                    <div className="progress-step">
                        <div className="step-bubble" aria-hidden="true">2</div>
                        <div className="step-info">
                            <span className="step-name">Service</span>
                            <span className="step-desc">What needs attention?</span>
                        </div>
                    </div>
                    <div className="progress-line" aria-hidden="true"></div>
                    <div className="progress-step">
                        <div className="step-bubble" aria-hidden="true">3</div>
                        <div className="step-info">
                            <span className="step-name">Schedule</span>
                            <span className="step-desc">Pick a time & confirm</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <main className="booking-page">
                <header className="page-header anim">
                    <span className="page-eyebrow">Step 1 of 3</span>
                    <h1 className="page-title">Select Your Vehicle</h1>
                    <p className="page-subtitle">Tell us what you're driving and where we should meet you.</p>
                </header>

                {/* PANEL 1 — VEHICLE DETAILS */}
                <section
                    className={`panel anim d1 ${isVehicleComplete ? 'complete' : ''} mode-${vehicleEntryMode} ${vehicleEntryMode === 'vin' && decodeResult !== 'none' ? 'vin-decoded' : ''}`}
                    id="vehicle-panel"
                >
                    <div className="panel-header">
                        <div className="panel-title-group">
                            <span className={`panel-icon${selectedVehicleImage ? ' has-vehicle-image' : ''}`} aria-hidden="true">
                                {selectedVehicleImage ? (
                                    <img src={selectedVehicleImage} alt="" />
                                ) : (
                                    <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                                        <circle cx="7" cy="17" r="2" />
                                        <path d="M9 17h6" />
                                        <circle cx="17" cy="17" r="2" />
                                    </svg>
                                )}
                            </span>
                            <h2 className="panel-title">Vehicle Details</h2>
                        </div>
                        <span className="panel-badge" style={{ display: isVehicleComplete ? 'flex' : 'none' }}>
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            Complete
                        </span>
                    </div>

                    <div className="id-tabs" role="tablist" aria-label="How would you like to identify your vehicle?">
                        <button
                            className={`id-tab ${vehicleEntryMode === 'ymm' ? 'is-active' : ''}`}
                            id="tab-ymm"
                            data-id-tab="ymm"
                            role="tab"
                            type="button"
                            aria-selected={vehicleEntryMode === 'ymm'}
                            aria-controls="ymm-panel"
                            tabIndex={vehicleEntryMode === 'ymm' ? 0 : -1}
                            onClick={() => setVehicleEntryMode('ymm')}
                            onKeyDown={handleVehicleTabKeyDown}
                        >
                            <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M3 6h18M7 12h10M10 18h4" />
                            </svg>
                            <span>Year, Make &amp; Model</span>
                        </button>
                        <button
                            className={`id-tab ${vehicleEntryMode === 'vin' ? 'is-active' : ''}`}
                            id="tab-vin"
                            data-id-tab="vin"
                            role="tab"
                            type="button"
                            aria-selected={vehicleEntryMode === 'vin'}
                            aria-controls="vin-section"
                            tabIndex={vehicleEntryMode === 'vin' ? 0 : -1}
                            onClick={() => setVehicleEntryMode('vin')}
                            onKeyDown={handleVehicleTabKeyDown}
                        >
                            <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14" />
                            </svg>
                            <span>Enter VIN</span>
                            <em className="id-tab-badge">Fastest</em>
                        </button>
                    </div>
                    <p className="id-tabs-hint">
                        Have your VIN handy? Use <strong>Enter VIN</strong> and we'll fill in your vehicle for you.
                    </p>

                    <div className="vin-section" id="vin-section" role="tabpanel" aria-labelledby="tab-vin">
                        <div className="vin-label-row">
                            <label className="field-label" htmlFor="vin-input">VIN Number <span style={{fontWeight:400,textTransform:'none',letterSpacing:0,fontFamily:'var(--font-body)',color:'var(--color-neutral-400)'}}>(auto-fills your vehicle details)</span></label>
                            <button className="vin-where" type="button" onClick={() => setIsVinTooltipOpen(true)}>Where's my VIN?</button>
                        </div>

                        <div className="vin-input-row">
                            <div className="vin-input-wrap">
                                <input
                                    className="field-input"
                                    id="vin-input"
                                    type="text"
                                    maxLength={17}
                                    inputMode="text"
                                    placeholder="e.g. 1HGCM82633A004352"
                                    value={vehicleData.vin}
                                    autoComplete="off"
                                    spellCheck={false}
                                    aria-describedby="vin-counter vin-hint"
                                    onChange={(e) => handleInputChange('vin', e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 17).toUpperCase())}
                                />
                                {vehicleData.vin && (
                                    <button className="vin-clear show" onClick={() => handleInputChange('vin', '')} type="button" aria-label="Clear VIN">
                                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                                            <path d="M18 6 6 18M6 6l12 12" />
                                        </svg>
                                    </button>
                                )}
                            </div>
                            <button
                                className={`btn-decode ${vehicleData.vin.length === 17 ? 'ready' : ''} ${isDecoding ? 'loading' : ''}`}
                                onClick={handleDecodeVin}
                                disabled={vehicleData.vin.length !== 17 || isDecoding}
                                type="button"
                            >
                                {!isDecoding ? (
                                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 2"/>
                                    </svg>
                                ) : (
                                    <svg className="icon-spin" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M14 8A6 6 0 1 1 8 2"/>
                                    </svg>
                                )}
                                <span>{isDecoding ? 'Decoding...' : 'Decode VIN'}</span>
                            </button>
                        </div>

                        <div className="vin-meta">
                            <span className="vin-hint-text" id="vin-hint">17-character Vehicle Identification Number</span>
                            <span className={`vin-counter ${vehicleData.vin.length === 17 ? 'ready' : ''}`} id="vin-counter" aria-live="polite">{vehicleData.vin.length} / 17</span>
                        </div>

                        {decodeResult === 'success' && (
                            <div className="vin-result success show" role="status">
                                <span className="vin-result-icon">✅</span>
                                <div className="vin-result-text">
                                    <strong>VIN Decoded Successfully</strong>
                                    Fields have been auto-filled above — please review and confirm the details.
                                </div>
                            </div>
                        )}
                        {decodeResult === 'partial' && (
                            <div className="vin-result partial show" role="status">
                                <span className="vin-result-icon">⚠️</span>
                                <div className="vin-result-text">
                                    <strong>Partial Match</strong>
                                    We identified the make and year — please fill in the remaining fields above.
                                </div>
                            </div>
                        )}
                        {decodeResult === 'unrecognized' && (
                            <div className="vin-result partial show" role="status">
                                <span className="vin-result-icon">⚠️</span>
                                <div className="vin-result-text">
                                    <strong>VIN Not Recognised</strong>
                                    Please fill in your vehicle details below.
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="vin-fields-heading" aria-hidden="true">Your vehicle — please confirm</div>
                    <div className="field-grid-4" id="ymm-panel" role="group" aria-label="Vehicle details">
                        <div className="field">
                            <label className="field-label" htmlFor="sel-year">Year</label>
                            <div className="select-wrap">
                                <select
                                    className={`field-select ${vehicleData.year ? 'has-value' : ''}`}
                                    id="sel-year"
                                    value={vehicleData.year}
                                    onChange={(e) => handleInputChange('year', e.target.value)}
                                    disabled={loadingYears}
                                    aria-required="true"
                                >
                                    <option value="" disabled>{loadingYears ? 'Loading...' : 'Year'}</option>
                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="field">
                            <label className="field-label" htmlFor="sel-make">Make</label>
                            <div className="select-wrap">
                                <select
                                    className={`field-select ${vehicleData.make ? 'has-value' : ''}`}
                                    id="sel-make"
                                    value={vehicleData.make}
                                    onChange={(e) => handleInputChange('make', e.target.value)}
                                    disabled={!vehicleData.year || loadingMakes}
                                    aria-required="true"
                                >
                                    <option value="" disabled>{loadingMakes ? 'Loading...' : 'Make'}</option>
                                    {makes.map(m => <option key={m.make} value={m.make}>{m.make}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className={`field ${!vehicleData.make ? 'field-locked' : ''}`}>
                            <label className="field-label" htmlFor="sel-model">Model</label>
                            <div className="select-wrap">
                                <select
                                    className={`field-select ${vehicleData.model ? 'has-value' : ''}`}
                                    id="sel-model"
                                    value={vehicleData.model}
                                    onChange={(e) => handleInputChange('model', e.target.value)}
                                    disabled={!vehicleData.make || loadingModels}
                                    aria-required="true"
                                >
                                    <option value="" disabled>{loadingModels ? 'Loading...' : 'Model'}</option>
                                    {models.map(m => <option key={m.model} value={m.model ?? ""}>{m.model}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="field">
                            <label className="field-label" htmlFor="input-trim">Trim</label>
                            <div className="select-wrap">
                                <select
                                    className={`field-select ${vehicleData.trim ? 'has-value' : ''}`}
                                    id="input-trim"
                                    value={vehicleData.trim}
                                    onChange={(e) => handleInputChange('trim', e.target.value)}
                                    disabled={!vehicleData.model || loadingTrims}
                                    aria-required="true"
                                >
                                    <option value="" disabled>{loadingTrims ? 'Loading...' : 'Trim'}</option>
                                    {trims.map((trim, idx) => (
                                        <option key={`${trim.model_trim}-${idx}`} value={trim.model_trim ?? ''}>
                                            {trim.model_trim}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                </section>

                {/* PANEL 2 — SERVICE LOCATION */}
                <section className={`panel anim d2 ${vehicleData.location ? 'complete' : ''}`} id="location-panel">
                    <div className="panel-header">
                        <div className="panel-title-group">
                            <span className="panel-icon" aria-hidden="true">
                                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                    <circle cx="12" cy="10" r="3" />
                                </svg>
                            </span>
                            <h2 className="panel-title">Service Location</h2>
                        </div>
                        <span className="panel-badge" style={{ display: vehicleData.location ? 'flex' : 'none' }}>
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            Selected
                        </span>
                    </div>

                    <p className="location-description">
                        Choose the area closest to where you'd like us to come. We'll confirm the exact address on the next step.
                    </p>

                    <div className="location-grid" role="radiogroup">
                        {LOCATIONS.map(loc => (
                            <label
                                key={loc.id}
                                className={`location-card ${vehicleData.location === loc.name ? 'selected' : ''}`}
                            >
                                <input
                                    type="radio"
                                    name="location"
                                    value={loc.name}
                                    checked={vehicleData.location === loc.name}
                                    onChange={() => handleInputChange('location', loc.name)}
                                />
                                <div className="loc-check" aria-hidden="true"></div>
                                <div className="loc-name">{loc.name}</div>
                                <span className="loc-tag">
                                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                                        <circle cx="5" cy="5" r="4"/><path d="M5 3v2l1.5 1.5"/>
                                    </svg>
                                    {loc.tag}
                                </span>
                            </label>
                        ))}
                    </div>
                </section>
            </main>

            {/* STICKY CONTINUE BAR */}
            <div className="continue-bar" role="contentinfo">
                <div className="continue-summary">
                    <span className="continue-label">Your selection</span>
                    <div className="continue-detail">
                        {isFormComplete ? (
                            <>
                                {vehicleData.year} {vehicleData.make} {vehicleData.model}
                                <span style={{color:'var(--color-neutral-400)',fontWeight:400}}> · </span>
                                {vehicleData.trim}
                                <span style={{color:'var(--color-neutral-400)',fontWeight:400}}> · </span>
                                {vehicleData.location}
                            </>
                        ) : (
                            <span className="placeholder">Complete both sections to continue</span>
                        )}
                    </div>
                </div>
                <button
                    className={`btn-continue ${isFormComplete ? 'active' : ''}`}
                    disabled={!isFormComplete || isLoading}
                    onClick={handleContinue}
                >
                    {isLoading ? 'Processing...' : 'Next: Service'}
                    {!isLoading && (
                        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M6 4l6 5-6 5"/>
                        </svg>
                    )}
                </button>
            </div>

            {/* VIN TOOLTIP MODAL */}
            {isVinTooltipOpen && (
                <div className="vin-tooltip-overlay show" role="dialog" aria-modal="true">
                    <div className="vin-tooltip-box">
                        <button className="vin-tooltip-close" onClick={() => setIsVinTooltipOpen(false)}>✕</button>
                        <h3>Where to Find Your VIN</h3>
                        <p>Your Vehicle Identification Number (VIN) is a unique 17-character code that identifies your vehicle. Here's where to look:</p>
                        <div className="vin-locations">
                            <div className="vin-loc-item">
                                <span className="vin-loc-icon">🚗</span>
                                <div>
                                    <div className="vin-loc-label">Dashboard (Driver's side)</div>
                                    <div className="vin-loc-desc">Look through the windshield at the lower corner of the dashboard on the driver's side.</div>
                                </div>
                            </div>
                            <div className="vin-loc-item">
                                <span className="vin-loc-icon">🚪</span>
                                <div>
                                    <div className="vin-loc-label">Driver's Door Frame</div>
                                    <div className="vin-loc-desc">Open the driver's door and look at the door frame or door jamb for a sticker or plate.</div>
                                </div>
                            </div>
                            <div className="vin-loc-item">
                                <span className="vin-loc-icon">📄</span>
                                <div>
                                    <div className="vin-loc-label">Vehicle Documents</div>
                                    <div className="vin-loc-desc">Found on your registration, insurance card, and title — usually labelled "VIN".</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* FLOATING RESUME CART */}
            {totalCartItems > 0 && !isCartDismissed && (
                <div className="floating-cart visible" id="floating-cart">
                    <button type="button" className="floating-cart-bubble" onClick={onCartClick} aria-label={`Open cart with ${totalCartItems} selected item${totalCartItems === 1 ? '' : 's'}`}>
                        <div className="floating-cart-icon">
                            <svg viewBox="0 0 16 16"><circle cx="6" cy="14" r="1"/><circle cx="13" cy="14" r="1"/><path d="M1 1h2l1.7 8.5a1 1 0 0 0 1 .8h7.1a1 1 0 0 0 1-.7L15 4H5"/></svg>
                            <span className="floating-cart-count">{totalCartItems}</span>
                        </div>
                        <div className="floating-cart-text">
                            <span className="floating-cart-label">Resume booking</span>
                            <span className="floating-cart-detail">You have {totalCartItems} item{totalCartItems !== 1 ? 's' : ''} in cart</span>
                        </div>
                    </button>
                    <button className="floating-cart-dismiss" type="button" aria-label="Dismiss cart prompt" onClick={() => setIsCartDismissed(true)}>✕</button>
                </div>
            )}
            <AppFooter />
        </div>
    );
};

export default VehiclePage;
