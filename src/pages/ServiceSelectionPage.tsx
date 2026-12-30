import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useCart, CartItem, CartService } from '../context/CartContext';
import AppFooter from '../Components/AppFooter';
import VehiclePickerModal, { SelectedVehicle } from '../Components/VehiclePickerModal';
import '../styles/ServiceSelectionPage.css';
import apiClient from '../apiServer/api';
import { getServicePhoto } from '../utils/servicePhotos';
import { calculateCartTotal, formatCartTotal } from '../utils/cartPricing';

interface VehicleData {
  vin: string;
  make: string;
  model: string;
  trim: string;
  year: string;
  color?: string;
  location?: string;
  imageBase64?: string | null;
}

interface MaintenancePackage {
  id: string;
  tier: string;
  priceSmall: string;
  priceLarge: string;
  services: string[];
  sub: string;
  featured?: boolean;
}

interface Question {
  text: string;
  type: 'yesno' | 'select' | 'comment' | 'text';
  options?: string[];
}

interface ServiceData {
  id: number;
  cat: string;
  name: string;
  time: string;
  desc: string;
  questions?: Question[];
  price?: string; // Some might have fixed prices, others "Quote"
}

const PACKAGES: MaintenancePackage[] = [
  { id: 'bronze', tier: 'Bronze', priceSmall: '$119.95', priceLarge: '$149.95', services: ['Oil Change', 'Vehicle Health Check'], sub: 'Essential' },
  { id: 'silver', tier: 'Silver', priceSmall: '$159.95', priceLarge: '$189.95', services: ['Oil Change', 'Alignment Inspection', 'Vehicle Health Check'], sub: 'Popular', featured: true },
  { id: 'gold', tier: 'Gold', priceSmall: '$319.95', priceLarge: '$349.95', services: ['Oil Change', 'Alignment Inspection', 'Brake Fluid Flush', 'Cabin Air Filter', 'Vehicle Health Check'], sub: 'Complete' }
];

const HEALTH_CHECK = ['Inspect & adjust all fluid levels under hood', '4-wheel tire rotation', 'Brake inspection', 'Battery test', 'Steering & suspension inspection', 'Inspect CV axle boot condition', 'Inspect lights, wipers & washers', 'Inspect air & cabin air filter', 'Weatherstrip lubrication', 'Check underbody for damage or leaks'];

const LARGE_MODELS = ['F-150', 'Silverado', 'Sierra', 'Tundra', 'Tacoma', '1500', '2500', '3500', 'Colorado', 'Canyon', 'Ranger', 'Frontier', 'Titan', 'Ridgeline', 'Maverick', 'Gladiator', 'Tahoe', 'Suburban', 'Expedition', 'Yukon', 'Sequoia', 'Armada', 'Wagoneer', '4Runner', 'Highlander', 'Pilot', 'Palisade', 'Telluride', 'Ascent', 'Atlas', 'Traverse', 'Explorer', 'Pathfinder', 'CX-90', 'GLS', 'X7', 'QX80', 'XC90', 'GX', 'LX', 'Durango', 'Grand Cherokee', 'Cybertruck'];

const ServiceSelectionPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { vehicle: navVehicle, imageBase64 } = (location.state as { vehicle: VehicleData; imageBase64: string | null }) || { vehicle: null, imageBase64: null };
  const { addToCart, items, updateCartItem } = useCart();

  // Load vehicle from session storage if missing (per template logic)
  const vehicle = useMemo(() => {
    if (navVehicle) return navVehicle;
    try {
      return JSON.parse(sessionStorage.getItem('autovivo_vehicle') || 'null');
    } catch (e) { return null; }
  }, [navVehicle]);

  const isLarge = useMemo(() => vehicle && LARGE_MODELS.includes(vehicle.model), [vehicle]);

  // Data State
  const [services, setServices] = useState<ServiceData[]>([]);
  const [categories, setCategories] = useState<string[]>(['All', 'Popular', 'Promo']);
  const [servicesError, setServicesError] = useState(false);
  
  // UI State
  const [activeCat, setActiveCat] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isVehiclePickerOpen, setIsVehiclePickerOpen] = useState(false);
  
  // Modal State
  const [modalSvc, setModalSvc] = useState<ServiceData | null>(null);
  const [modalPkg, setModalPkg] = useState<MaintenancePackage | null>(null);
  const [modalAnswers, setModalAnswers] = useState<Record<number, string>>({});
  const [modalEditMode, setModalEditMode] = useState(false);
  const [isHcOpen, setIsHcOpen] = useState(false);

  // Estimates state
  const [estimates, setEstimates] = useState<Record<string, string>>({});
  const [pricesLoading, setPricesLoading] = useState(false);

  // 1. Fetch all services on load
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await apiClient.get('/api/services/universal');
        const data = response.data;
        if (!Array.isArray(data.services)) {
          throw new Error('Universal services response did not contain a service list');
        }

        const serviceCatalog = data.services.filter((service: ServiceData) =>
          !PACKAGES.some(pkg => service.name === `${pkg.tier} Package`)
        );
        setServices(serviceCatalog);
        const serviceCategories = Array.from(new Set<string>(
          serviceCatalog.map((service: ServiceData) => service.cat)
            .filter((category: string) => category !== 'All' && category !== 'Popular' && category !== 'Promo')
        ));
        setCategories(['All', 'Popular', 'Promo', ...serviceCategories]);
        setActiveCat('All');
        setServicesError(false);
      } catch (error) {
        console.error('Error loading services:', error);
        setServicesError(true);
      }
    };
    fetchServices();
  }, []);

  // 2. Load universal prices for the selected vehicle.
  useEffect(() => {
    if (!vehicle || services.length === 0) return;

    let active = true;
    setEstimates({});
    setPricesLoading(true);

    const syncEstimates = async () => {
      try {
        const response = await apiClient.post('/api/services/estimate', {
          vehicle: {
            vin: vehicle.vin,
            make: vehicle.make,
            model: vehicle.model,
            year: vehicle.year,
            trim: vehicle.trim || '',
          },
        });

        const data = response.data;

        if (active) {
          const prices: Record<string, string> = {};
          services.forEach(service => {
            prices[service.name] = data.estimates?.[service.name] || 'Contact us';
          });
          setEstimates(prices);
        }
      } catch (err) {
        console.error('Universal price lookup failed:', err);
        if (active) {
          setEstimates(Object.fromEntries(services.map(service => [service.name, 'Contact us'])));
        }
      } finally {
        if (active) setPricesLoading(false);
      }
    };

    syncEstimates();

    return () => {
      active = false;
    };
  }, [vehicle, services]);

  // Get current cart status for each service
  const currentVehicleKey = vehicle ? (vehicle.vin || `${vehicle.make}-${vehicle.model}-${vehicle.year}`) : '';
  const vehicleCartItem = items.find(item => {
    const key = item.vehicle.vin || `${item.vehicle.make}-${item.vehicle.model}-${item.vehicle.year}`;
    return key === currentVehicleKey;
  });
  const selectedVehicleImage = imageBase64 || vehicle?.imageBase64 || vehicleCartItem?.imageBase64;

  const cartPkgId = vehicleCartItem?.packageName;
  const cartServices = useMemo(() => vehicleCartItem?.services || [], [vehicleCartItem]);

  const handleOpenSvcModal = (svc: ServiceData, existingAnswers?: { question: string; answer: string }[]) => {
    setModalSvc(svc);
    setModalPkg(null);
    setModalEditMode(!!existingAnswers);
    
    const initialAnswers: Record<number, string> = {};
    if (existingAnswers) {
      existingAnswers.forEach((a, i) => {
        initialAnswers[i] = a.answer;
      });
    }
    setModalAnswers(initialAnswers);
    setIsCartOpen(false);
  };

  const handleOpenPkgModal = (pkg: MaintenancePackage) => {
    setModalPkg(pkg);
    setModalSvc(null);
    setIsHcOpen(false);
    setIsCartOpen(false);
  };

  const handleCloseModal = () => {
    setModalSvc(null);
    setModalPkg(null);
    setModalAnswers({});
  };

  const handleModalAnswerChange = (qi: number, val: string) => {
    setModalAnswers(prev => ({ ...prev, [qi]: val }));
  };
  const closeVehiclePicker = useCallback(() => setIsVehiclePickerOpen(false), []);
  const handleChangeVehicle = (selected: SelectedVehicle, selectedImage: string | null) => {
    const updatedVehicle = { ...selected, imageBase64: selectedImage };
    sessionStorage.setItem('autovivo_vehicle', JSON.stringify(updatedVehicle));
    const selectedKey = selected.vin || `${selected.make}-${selected.model}-${selected.year}`;
    const existingItem = items.find(item => {
      const itemKey = item.vehicle.vin || `${item.vehicle.make}-${item.vehicle.model}-${item.vehicle.year}`;
      return itemKey === selectedKey;
    });
    if (existingItem) {
      updateCartItem(existingItem.id, {
        ...existingItem,
        vehicle: { ...existingItem.vehicle, color: selected.color },
        imageBase64: selectedImage || existingItem.imageBase64,
      });
    }
    setIsVehiclePickerOpen(false);
    navigate('/select-services', { state: { vehicle: updatedVehicle, imageBase64: selectedImage } });
  };

  const isModalReady = useMemo(() => {
    if (modalPkg) return true;
    if (!modalSvc) return false;
    const qs = modalSvc.questions || [];
    return qs.every((q, qi) => {
      if (q.type === 'comment') return true;
      const ans = modalAnswers[qi];
      return ans && ans.trim() !== '';
    });
  }, [modalSvc, modalPkg, modalAnswers]);

  const handleSelectPackage = (pkg: MaintenancePackage) => {
    if (!vehicle) return;
    if (cartPkgId === pkg.tier) {
      handleRemovePackage();
      return;
    }

    const newPrice = parseFloat((isLarge ? pkg.priceLarge : pkg.priceSmall).replace('$', ''));
    const oldPrice = cartPkgId
      ? parseFloat(PACKAGES.find(existing => existing.tier === cartPkgId)?.[isLarge ? 'priceLarge' : 'priceSmall'].replace('$', '') || '0')
      : 0;
    const newItem: CartItem = {
      ...(vehicleCartItem || {
        id: '',
        vehicle: {
          vin: vehicle.vin || '',
          make: vehicle.make,
          model: vehicle.model,
          trim: vehicle.trim || '',
          year: String(vehicle.year),
          color: vehicle.color,
        },
        imageBase64: selectedVehicleImage || null,
        packageName: null,
        services: [],
        totalPrice: 0,
      }),
      vehicle: {
        vin: vehicleCartItem?.vehicle.vin || vehicle.vin || '',
        make: vehicle.make,
        model: vehicle.model,
        trim: vehicle.trim || '',
        year: String(vehicle.year),
        color: vehicle.color || vehicleCartItem?.vehicle.color,
      },
      imageBase64: selectedVehicleImage || vehicleCartItem?.imageBase64 || null,
      packageName: pkg.tier,
      totalPrice: (vehicleCartItem?.totalPrice || 0) - oldPrice + newPrice,
    };

    if (vehicleCartItem) {
      updateCartItem(vehicleCartItem.id, newItem);
    } else {
      addToCart(newItem);
    }
  };

  const handleAddToCart = () => {
    if (!vehicle) return;

    if (modalPkg) {
      if (cartPkgId === modalPkg.tier) {
        handleRemovePackage();
      } else {
        handleSelectPackage(modalPkg);
      }
      handleCloseModal();
    } else if (modalSvc) {
      const qs = modalSvc.questions || [];
      const answers = qs.map((q, qi) => ({ question: q.text, answer: modalAnswers[qi] || '' }));
      
      const newService: CartService = {
        title: modalSvc.name,
        price: estimates[modalSvc.name] || modalSvc.price || 'Contact us',
        desc: modalSvc.desc,
        category: modalSvc.cat,
        answers
      };

      if (modalEditMode) {
        // Update existing service
        const updatedServices = cartServices.map(s => s.title === modalSvc.name ? newService : s);
        const newItem: CartItem = {
          ...vehicleCartItem!,
          imageBase64: vehicleCartItem!.imageBase64 || selectedVehicleImage || null,
          services: updatedServices
        };
        updateCartItem(vehicleCartItem!.id, newItem);
      } else {
        // Add new service
        const existingServices = cartServices.filter(s => s.title !== modalSvc.name);
        const newItem: CartItem = {
          ...(vehicleCartItem || {
            id: '',
            vehicle,
            imageBase64: selectedVehicleImage || null,
            packageName: null,
            services: [],
            totalPrice: 0
          }),
          imageBase64: vehicleCartItem?.imageBase64 || selectedVehicleImage || null,
          services: [...existingServices, newService]
        };
        if (vehicleCartItem) {
          updateCartItem(vehicleCartItem.id, newItem);
        } else {
          addToCart(newItem);
        }
      }
      handleCloseModal();
    }
  };

  const handleToggleService = (svc: ServiceData) => {
    if (!vehicle) return;

    const inCart = cartServices.some(s => s.title === svc.name);
    if (inCart) {
      // Remove
      const updatedServices = cartServices.filter(s => s.title !== svc.name);
      const newItem: CartItem = {
        ...vehicleCartItem!,
        services: updatedServices
      };
      updateCartItem(vehicleCartItem!.id, newItem);
    } else {
      // Add (check for questions)
      const qs = (svc.questions || []).filter(q => q.type !== 'comment');
      if (qs.length > 0) {
        handleOpenSvcModal(svc);
      } else {
        const newItem: CartItem = {
          ...(vehicleCartItem || {
            id: '',
            vehicle,
            imageBase64: selectedVehicleImage || null,
            packageName: null,
            services: [],
            totalPrice: 0
          }),
          imageBase64: vehicleCartItem?.imageBase64 || selectedVehicleImage || null,
          services: [...cartServices, { title: svc.name, price: estimates[svc.name] || 'Contact us', desc: svc.desc, category: svc.cat }]
        };
        if (vehicleCartItem) {
          updateCartItem(vehicleCartItem.id, newItem);
        } else {
          addToCart(newItem);
        }
      }
    }
  };

  const handleRemoveService = (title: string) => {
    if (!vehicleCartItem) return;
    const updatedServices = cartServices.filter(s => s.title !== title);
    updateCartItem(vehicleCartItem.id, { ...vehicleCartItem, services: updatedServices });
  };

  const handleRemovePackage = () => {
    if (!vehicleCartItem) return;
    const pkg = PACKAGES.find(p => p.tier === cartPkgId);
    const price = pkg ? parseFloat(pkg[isLarge ? 'priceLarge' : 'priceSmall'].replace('$', '')) : 0;
    updateCartItem(vehicleCartItem.id, { ...vehicleCartItem, packageName: null, totalPrice: vehicleCartItem.totalPrice - price });
  };

  const handleEditService = (title: string) => {
    const svc = services.find((s: ServiceData) => s.name === title);
    const cartSvc = cartServices.find((s: any) => s.title === title);
    if (svc && cartSvc) {
      handleOpenSvcModal(svc, cartSvc.answers);
    }
  };

  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    
    let list = services;
    if (activeCat !== 'Promo' && activeCat !== 'All') {
      list = list.filter((s: ServiceData) => s.cat === activeCat);
    }
    if (q) {
      list = services.filter((s: ServiceData) => 
        s.name.toLowerCase().includes(q) || 
        s.cat.toLowerCase().includes(q) || 
        (s.desc || '').toLowerCase().includes(q)
      );
    }

    return activeCat === 'Promo' && !q ? [] : list;
  }, [services, activeCat, searchTerm]);

  const showPromo = (activeCat === 'All' || activeCat === 'Promo') && !searchTerm.trim();

  const cartCount = (cartPkgId ? 1 : 0) + cartServices.length;
  const cartTotalText = useMemo(
    () => vehicleCartItem ? formatCartTotal(calculateCartTotal([vehicleCartItem])) : '—',
    [vehicleCartItem]
  );
  const usedPhotos: string[] = [];

  if (!vehicle) {
    return <Navigate to="/select-vehicle" replace />;
  }

  return (
    <div className="service-selection-container">
      {/* NAV */}
      <nav className="nav">
        <a href="/" className="nav-logo" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
          <img className="nav-logo-img" src="/autovivo/logo-web.webp" alt="AutoVivo" />
        </a>
        <button className="nav-back" onClick={() => navigate('/select-vehicle')}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3L5 8l5 5"/></svg>
          Back
        </button>
      </nav>

      {/* VEHICLE HEADER */}
      <div className="vehicle-bar">
        <div className="vb-info">
          <span className="vb-car">
            {selectedVehicleImage ? (
              <img className="vb-car-photo" src={selectedVehicleImage} alt={`${vehicle?.year} ${vehicle?.make} ${vehicle?.model}`} />
            ) : (
              <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
            )}
          </span>
          <span className="vb-name">{vehicle?.year} {vehicle?.make} {vehicle?.model} {vehicle?.trim}</span>
          {vehicle?.color && <span className="vb-color-tag">{vehicle.color.charAt(0).toUpperCase()}{vehicle.color.slice(1)}</span>}
          <span className="vb-sep"></span>
          <span className="vb-loc"><svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg><span>{vehicle?.location || 'Select Location'}</span></span>
        </div>
        <button className="vb-edit-button" type="button" onClick={() => setIsVehiclePickerOpen(true)}>Edit vehicle</button>
        <button className="vb-cart-btn" onClick={() => setIsCartOpen(true)} type="button" aria-label="View cart">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="14" r="1"/><circle cx="13" cy="14" r="1"/><path d="M1 1h2l1.7 8.5a1 1 0 0 0 1 .8h7.1a1 1 0 0 0 1-.7L15 4H5"/></svg>
          Cart
          <span className={`cart-badge ${cartCount > 0 ? 'show' : ''}`}>{cartCount}</span>
        </button>
      </div>

      {/* PROGRESS */}
      <div className="booking-progress">
        <div className="progress-inner">
          <div className="progress-step done"><div className="step-bubble"><svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></div><span className="step-name">Vehicle</span></div>
          <div className="progress-line"></div>
          <div className="progress-step active" aria-current="step"><div className="step-bubble">2</div><span className="step-name">Service</span></div>
          <div className="progress-line"></div>
          <div className="progress-step"><div className="step-bubble">3</div><span className="step-name">Schedule</span></div>
        </div>
      </div>

      {/* MAIN */}
      <main className="page">
        <header className="anim">
          <div className="page-eyebrow">Step 2 of 3</div>
          <h1 className="page-title">Choose Your Package</h1>
          <p className="page-sub">Choose a maintenance package or build a service plan that fits your vehicle.</p>
        </header>

        <div className="service-page-layout">
          <div className="service-main-column">
        <div className="svc-controls anim d1">
          <div className="svc-search-wrap">
            <span className="svc-search-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="7" cy="7" r="5"/><path d="M12 12l3 3"/></svg></span>
            <input 
              className="svc-search" 
              type="search" 
              placeholder="Search services..." 
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (e.target.value.trim()) setActiveCat('All');
              }}
              autoComplete="off" 
            />
          </div>
        </div>

        <div className="filter-bar anim d2">
          {categories.map(cat => (
            <button 
              key={cat}
              className={`filter-pill ${cat === 'Promo' ? 'promo-pill' : ''} ${activeCat === cat ? 'active' : ''}`}
              onClick={() => { setActiveCat(cat); setSearchTerm(''); }}
            >
              {cat}
            </button>
          ))}
        </div>

        {showPromo && (
          <section className="package-section" aria-labelledby="package-section-title">
            <div className="package-section-heading">
              <div>
                <span className="page-eyebrow">Good care, made simple</span>
                <h2 id="package-section-title">Maintenance packages</h2>
              </div>
              <span className="package-section-note">Starting prices shown for your vehicle</span>
            </div>
            <div className="package-grid">
              {PACKAGES.map(pkg => {
                const price = isLarge ? pkg.priceLarge : pkg.priceSmall;
                const inCart = cartPkgId === pkg.tier;
                return (
                  <article key={pkg.id} className={`package-option-card${inCart ? ' selected' : ''}`}>
                    <label className="package-option-label">
                      <input
                        type="radio"
                        name="maintenance-package"
                        value={pkg.tier}
                        checked={inCart}
                        onClick={() => {
                          if (inCart) handleRemovePackage();
                        }}
                        onChange={() => handleSelectPackage(pkg)}
                      />
                      <span className={`package-option-mark package-option-mark-${pkg.id}`} aria-hidden="true">
                        {pkg.tier.slice(0, 1)}
                      </span>
                      <span className="package-option-copy">
                        <span className="package-option-title-row">
                          <strong>{pkg.tier} Package</strong>
                          {pkg.featured && <span className="package-popular-badge">Most popular</span>}
                        </span>
                        <span className="package-option-sub">{pkg.sub} maintenance plan</span>
                        <span className="package-option-services">{pkg.services.join(' · ')}</span>
                      </span>
                      <span className="package-option-price">
                        <small>Starting at</small>
                        <strong>{price}</strong>
                        <small>{isLarge ? 'Truck / large SUV' : 'Car / small SUV'}</small>
                      </span>
                    </label>
                    <button className="package-info-link" type="button" onClick={() => handleOpenPkgModal(pkg)}>
                      Package info
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <div className="svc-grid">
          {/* Regular Services */}
          {filteredServices.map((svc, index) => {
            const inCart = cartServices.some(s => s.title === svc.name);
            const hasQs = svc.questions && svc.questions.filter(q => q.type !== 'comment').length > 0;
            const photo = getServicePhoto(svc, index, usedPhotos.slice(-3));
            usedPhotos.push(photo.key);
            return (
              <div key={svc.id} className={`svc-card ${inCart ? 'in-cart' : ''}`} onClick={() => handleToggleService(svc)}>
                <div className="svc-card-img">
                  {photo.serviceImage ? (
                    <img
                      src={photo.serviceImage}
                      width="800"
                      height="600"
                      alt={svc.name}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        if (!event.currentTarget.dataset.fallbackApplied) {
                          event.currentTarget.dataset.fallbackApplied = 'true';
                          event.currentTarget.src = photo.fallback;
                        }
                      }}
                    />
                  ) : (
                    <picture>
                      <source type="image/webp" srcSet={`${photo.small} 480w, ${photo.medium} 800w`} sizes="(max-width: 640px) 96px, 500px" />
                      <img src={photo.fallback} width="800" height="600" alt={photo.alt} loading="lazy" decoding="async" />
                    </picture>
                  )}
                </div>
                <div className="svc-card-row">
                  <div className="svc-body">
                    <div className="svc-name">{svc.name}</div>
                    <div className="svc-meta">
                      <span className="svc-cat">{svc.cat}</span>
                      {svc.time && <span className="svc-time">{svc.time}</span>}
                      {hasQs && <span className="svc-has-qs">Intake form</span>}
                      {estimates[svc.name] ? (
                        <span className="svc-cat" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
                          {estimates[svc.name]}
                        </span>
                      ) : pricesLoading ? (
                        <span className="svc-cat">Loading price...</span>
                      ) : null}
                    </div>
                    {svc.desc && <div className="svc-desc">{svc.desc}</div>}
                  </div>
                  <button 
                    className={`svc-add ${inCart ? 'added' : ''}`} 
                    onClick={(event) => { event.stopPropagation(); handleToggleService(svc); }}
                    type="button"
                    aria-label={`${inCart ? 'Remove' : 'Add'} ${svc.name}`}
                  >
                    {inCart ? '✓' : '+'}
                  </button>
                </div>
              </div>
            );
          })}

          {servicesError ? (
            <div className="svc-empty" role="alert">
              <h3>Services are temporarily unavailable</h3>
              <p>We couldn't load the service list. Please try again later.</p>
            </div>
          ) : !filteredServices.length && !showPromo && (
            <div className="svc-empty">
              <h3>No services found</h3>
              <p>Try a different search or category.</p>
            </div>
          )}
        </div>
          </div>

          <aside className="package-summary-card" aria-labelledby="package-summary-title">
            <div className="package-summary-heading">
              <h2 id="package-summary-title">Summary</h2>
              <span>Step 2 of 3</span>
            </div>
            <div className="package-summary-vehicle">
              {selectedVehicleImage ? (
                <img src={selectedVehicleImage} alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`} />
              ) : (
                <span className="package-summary-car-placeholder" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 13 1.6-4.3A2.5 2.5 0 0 1 7 7h10a2.5 2.5 0 0 1 2.4 1.7L21 13v5h-2v-2H5v2H3z" /><path d="M5 13h14M7 16h.01M17 16h.01" /></svg>
                </span>
              )}
              <div>
                <strong>{vehicle.year} {vehicle.make} {vehicle.model}</strong>
                <span>{[vehicle.trim, vehicle.color && `${vehicle.color.charAt(0).toUpperCase()}${vehicle.color.slice(1)}`].filter(Boolean).join(' · ')}</span>
              </div>
            </div>
            <div className="package-summary-selections">
              {cartPkgId ? (
                <div className="package-summary-line">
                  <span><span className={`pkg-dot pkg-dot-${cartPkgId.toLowerCase()}`} aria-hidden="true" />{cartPkgId} Maintenance Package</span>
                  <strong>{PACKAGES.find(pkg => pkg.tier === cartPkgId)?.[isLarge ? 'priceLarge' : 'priceSmall']}</strong>
                </div>
              ) : null}
              {cartServices.map(service => (
                <div className="package-summary-line" key={service.title}>
                  <span>{service.title}</span>
                  <strong>{service.price}</strong>
                </div>
              ))}
              {cartCount === 0 && (
                <p className="package-summary-empty">Choose a package or add an individual service to continue.</p>
              )}
            </div>
            <div className="package-summary-total">
              <span>Estimated total</span>
              <strong>{cartTotalText}</strong>
            </div>
            <p className="package-summary-note">Package prices are starting rates. Individual service estimates are confirmed before booking.</p>
            <button
              className="package-summary-continue"
              type="button"
              disabled={cartCount === 0}
              onClick={() => navigate('/booking-appointment')}
            >
              Continue
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 3l6 5-6 5" /></svg>
            </button>
            <button className="package-summary-view-cart" type="button" onClick={() => setIsCartOpen(true)}>View cart</button>
          </aside>
        </div>
      </main>

      <AppFooter />

      {/* SERVICE POPUP MODAL */}
      <div className={`svc-modal-overlay ${modalSvc || modalPkg ? 'open' : ''}`} onClick={handleCloseModal} role="dialog" aria-modal="true" aria-labelledby="svc-modal-title">
        <div className="svc-modal" onClick={e => e.stopPropagation()}>
          <div className="svc-modal-header">
            <div className="svc-modal-title-group">
              <div className="svc-modal-eyebrow">
                {modalPkg ? 'Maintenance Package' : 'A few quick questions'}
              </div>
              <div className="svc-modal-title" id="svc-modal-title">
                {modalPkg ? <><span className={`pkg-dot pkg-dot-${modalPkg.id}`} aria-hidden="true"></span>{modalPkg.tier} Package</> : modalSvc?.name}
              </div>
            </div>
            <button className="svc-modal-close" onClick={handleCloseModal} aria-label="Close"><svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
          
          <div className="svc-modal-body">
            {modalPkg ? (
              <>
                <div className="pkg-modal-prices">
                  <div className="pkg-modal-price-row">
                    <span className="pkg-modal-price-type">{isLarge ? 'Truck / Large SUV' : 'Car / Small SUV'}</span>
                    <span className="pkg-modal-price-val hi">from {isLarge ? modalPkg.priceLarge : modalPkg.priceSmall}</span>
                  </div>
                  <div className="pkg-modal-price-row">
                    <span className="pkg-modal-price-type">{!isLarge ? 'Truck / Large SUV' : 'Car / Small SUV'}</span>
                    <span className="pkg-modal-price-val">from {!isLarge ? modalPkg.priceLarge : modalPkg.priceSmall}</span>
                  </div>
                </div>
                <ul className="pkg-modal-services">
                  {modalPkg.services.map((s: string) => <li key={s}>{s}</li>)}
                </ul>
                <button className="pkg-modal-hc-toggle" onClick={() => setIsHcOpen(!isHcOpen)}>
                  {isHcOpen ? 'Hide Health Check details' : 'View 15-point Health Check details'}
                </button>
                {isHcOpen && (
                  <ul className="pkg-modal-hc-list open">
                    {HEALTH_CHECK.map(h => <li key={h}>{h}</li>)}
                  </ul>
                )}
                <p className="pkg-modal-fine">* Includes up to 5L of Dexos full synthetic oil, OE filter, lube and 15-point check. Diesel engines subject to surcharge (+$99.95). Not valid with same service offers/discounts.</p>
              </>
            ) : (
              <>
                {modalSvc?.questions?.length ? (
                  <p className="svc-modal-intro">Please answer the questions below so our technician can prepare for your appointment.</p>
                ) : (
                  <p className="svc-modal-intro">No additional information required. Click "Add to Cart" to proceed.</p>
                )}
                {modalSvc?.questions?.map((q, qi) => (
                  <div key={qi} className="modal-q-block">
                    <div className="modal-q-label">{q.text} {q.type !== 'comment' && <span className="modal-q-required">*</span>}</div>
                    
                    {q.type === 'yesno' && (
                      <div className="modal-radio-group">
                        {['Yes', 'No'].map(opt => (
                          <label key={opt} className={`modal-radio-opt ${modalAnswers[qi] === opt ? 'selected' : ''}`} onClick={() => handleModalAnswerChange(qi, opt)}>
                            <div className="modal-radio-dot"></div>
                            <span className="modal-radio-text">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                    
                    {q.type === 'select' && (
                      <div className="modal-radio-group">
                        {q.options?.map(opt => (
                          <label key={opt} className={`modal-radio-opt ${modalAnswers[qi] === opt ? 'selected' : ''}`} onClick={() => handleModalAnswerChange(qi, opt)}>
                            <div className="modal-radio-dot"></div>
                            <span className="modal-radio-text">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {q.type === 'text' && (
                      <input 
                        className="modal-text-input" 
                        type="text" 
                        placeholder="Type your answer..." 
                        value={modalAnswers[qi] || ''}
                        onChange={(e) => handleModalAnswerChange(qi, e.target.value)}
                      />
                    )}

                    {q.type === 'comment' && (
                      <textarea 
                        className="modal-textarea" 
                        placeholder="Optional — add any notes for your technician..." 
                        rows={3}
                        value={modalAnswers[qi] || ''}
                        onChange={(e) => handleModalAnswerChange(qi, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </>
            )}
          </div>

          <div className="svc-modal-footer">
            <button className="btn-modal-cancel" onClick={handleCloseModal}>Cancel</button>
            <button 
              className={`btn-modal-add ${isModalReady ? 'ready' : ''}`} 
              disabled={!isModalReady}
              onClick={handleAddToCart}
            >
              {modalPkg ? (cartPkgId === modalPkg.tier ? 'Remove Package' : 'Add to Cart') : (modalEditMode ? 'Save Changes' : 'Add to Cart')}
            </button>
          </div>
        </div>
      </div>

      {/* CART MODAL (SIDE PANEL) */}
      <div className={`cart-overlay ${isCartOpen ? 'open' : ''}`} onClick={() => setIsCartOpen(false)}></div>
      <div className={`cart-panel ${isCartOpen ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Your cart">
        <div className="cart-header">
          <h2 className="cart-title">Your Cart {cartCount > 0 && `(${cartCount})`}</h2>
          <button className="cart-close" onClick={() => setIsCartOpen(false)} aria-label="Close cart"><svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
        
        <div className="cart-items">
          {cartCount === 0 ? (
            <div className="cart-empty">
              <div className="cart-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg></div>
              <p>Your cart is empty.<br />Add a package or individual services.</p>
            </div>
          ) : (
            <>
              {cartPkgId && (
                <>
                  <div className="cart-section-label">Package</div>
                  <div className="cart-item">
                    <div className="cart-item-main">
                      <div className="cart-item-body">
                        <div className="cart-item-name">
                          <span className={`pkg-dot pkg-dot-${cartPkgId?.toLowerCase()}`} aria-hidden="true"></span>{cartPkgId} Maintenance Package
                        </div>
                        <div className="cart-item-detail">Oil change, health check & more</div>
                      </div>
                      <span className="cart-item-price">
                        {PACKAGES.find(p => p.tier === cartPkgId)?.[isLarge ? 'priceLarge' : 'priceSmall']}
                      </span>
                      <div className="cart-item-actions">
                        <button className="cart-item-btn cart-item-rm" onClick={handleRemovePackage} aria-label={`Remove ${cartPkgId} Package`}>✕</button>
                      </div>
                    </div>
                  </div>
                </>
              )}
              
              {cartServices.length > 0 && (
                <>
                  <div className="cart-section-label">Individual Services</div>
                  {cartServices.map((s, idx) => (
                    <div key={idx} className="cart-item">
                      <div className="cart-item-main">
                        <div className="cart-item-body">
                          <div className="cart-item-name">{s.title}</div>
                          <div className="cart-item-detail">{s.desc}</div>
                        </div>
                        <span className="cart-item-price">{s.price}</span>
                        <div className="cart-item-actions">
                          {s.answers?.length ? (
                            <button className="cart-item-btn cart-item-edit" onClick={() => handleEditService(s.title)} aria-label={`Edit ${s.title}`}>✎</button>
                          ) : null}
                          <button className="cart-item-btn cart-item-rm" onClick={() => handleRemoveService(s.title)} aria-label={`Remove ${s.title}`}>✕</button>
                        </div>
                      </div>
                      {s.answers?.length ? (
                        <div className="cart-answers">
                          {s.answers.map((a, ai) => (
                            <div key={ai} className="cart-answer-row">
                              <span className="cart-answer-q">{a.question.substring(0, 40)}:</span>
                              <span className="cart-answer-a">{a.answer}</span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>

        <div className="cart-footer">
          <div className="cart-total-row">
            <span className="cart-total-label">Estimated Total</span>
            <span className="cart-total-val">{cartTotalText}</span>
          </div>
          <p className="cart-note">Individual service pricing confirmed at appointment. Package prices are starting rates.</p>
          <button className="btn-cart-continue" disabled={cartCount === 0} onClick={() => navigate('/booking-appointment')}>
            Next: Schedule
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3l6 5-6 5"/></svg>
          </button>
        </div>
      </div>

      {/* STICKY BAR */}
      <div className="sticky-bar">
        <div className="sb-info">
          <span className="sb-label">Your Cart</span>
          <div className="sb-detail">
            {cartCount === 0 ? (
              <span className="muted">No items yet</span>
            ) : (
              <>
                {cartPkgId ? `${cartPkgId} Package` : ''}
                {cartPkgId && cartServices.length ? ' + ' : ''}
                {cartServices.length ? `${cartServices.length} service${cartServices.length !== 1 ? 's' : ''}` : ''}
              </>
            )}
          </div>
        </div>
        <div className="sb-actions">
          <button className="btn-view-cart" onClick={() => setIsCartOpen(true)}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}><circle cx="6" cy="14" r="1"/><circle cx="13" cy="14" r="1"/><path d="M1 1h2l1.7 8.5a1 1 0 0 0 1 .8h7.1a1 1 0 0 0 1-.7L15 4H5"/></svg>
            View Cart
          </button>
          <button className={`btn-continue ${cartCount > 0 ? 'active' : ''}`} disabled={cartCount === 0} onClick={() => navigate('/booking-appointment')}>
            Next: Schedule
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3l6 5-6 5"/></svg>
          </button>
        </div>
      </div>

      <VehiclePickerModal
        isOpen={isVehiclePickerOpen}
        onClose={closeVehiclePicker}
        onAddCar={handleChangeVehicle}
      />

    </div>
  );
};

export default ServiceSelectionPage;
