import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppFooter from '../Components/AppFooter';
import { useCart } from '../context/CartContext';
import { getCartSelectionCount } from '../utils/cartPricing';
import VehiclePickerModal, { SelectedVehicle } from '../Components/VehiclePickerModal';
import '../styles/LandingPage.css';

const heroSlides = [
  {
    wide: '/autovivo/hero/hero-1-wide.webp',
    tall: '/autovivo/hero/hero-1-tall.webp',
    alt: "AutoVivo technician working under the hood of a customer's vehicle in their driveway",
  },
  {
    wide: '/autovivo/hero/hero-2-wide.webp',
    tall: '/autovivo/hero/hero-2-tall.webp',
    alt: "AutoVivo technician running a computer diagnostic from the driver's seat",
  },
  {
    wide: '/autovivo/hero/hero-3-wide.webp',
    tall: '/autovivo/hero/hero-3-tall.webp',
    alt: 'AutoVivo technician servicing a vehicle at a customer location',
  },
  {
    wide: '/autovivo/hero/hero-4-wide.webp',
    tall: '/autovivo/hero/hero-4-tall.webp',
    alt: 'Technician using a diagnostic laptop inside a customer vehicle',
  },
];

const reviews = [
  {
    name: 'Sarah L.',
    initials: 'SL',
    color: '#2e7d32',
    text: 'Amazing service. The mechanic came to my driveway and fixed my brakes in under an hour.',
  },
  {
    name: 'Heather',
    initials: 'H',
    color: '#1565c0',
    text: 'My car wouldn’t start and it turned out to be a bad alternator. The mechanic came right to my location, diagnosed it quickly, and had the replacement done efficiently. No upselling — just honest work and solid communication throughout. Super convenient.',
  },
  {
    name: 'Jeff B.',
    initials: 'JB',
    color: '#e65100',
    text: 'Booked an oil change and tire change, and they came right to my driveway in Scarborough. The technician was on time, friendly, and worked efficiently — done in about an hour while I stayed inside working. Pricing was fair and exactly as listed. This is 100% how I’ll be servicing my car going forward.',
  },
  {
    name: 'Shawn',
    initials: 'S',
    color: '#6a1b9a',
    text: 'Got a new infotainment system installed and the service was excellent. The mechanic was on time, professional, and did a clean installation. Everything works perfectly and was explained clearly before he left. Highly recommend.',
  },
  {
    name: 'Shania M.',
    initials: 'SM',
    color: '#00695c',
    text: 'Fast, clean, and affordable. Will definitely be using them again.',
  },
  {
    name: 'Alex',
    initials: 'A',
    color: '#b71c1c',
    text: 'Reliable, honest, and professional auto service — delivering high quality care at a fair price, right when you need it.',
  },
  {
    name: 'Alyssa',
    initials: 'A',
    color: '#f57f17',
    text: 'Way better than going to a shop. Booked online and they came to my condo in Scarborough. Highly recommend.',
  },
  {
    name: 'Dylan G.',
    initials: 'DG',
    color: '#1565c0',
    text: 'Got my brakes serviced and the experience was great. The mechanic was punctual, explained what needed to be replaced, and completed the job quickly and professionally. The car feels much safer — braking is smooth again. Really convenient mobile service.',
  },
  {
    name: 'Shuaib S.',
    initials: 'SS',
    color: '#2e7d32',
    text: 'I had a minor brake issue and thought I’d have to take my car to a shop. These guys came to my driveway, diagnosed the problem, and fixed it in under an hour. Honest, transparent, and very friendly — highly recommend this mobile auto hub.',
  },
  {
    name: 'Jamal',
    initials: 'J',
    color: '#00695c',
    text: 'I was honestly skeptical at first, but this was one of the easiest car service experiences I’ve had. Booked an oil change and they came right to my place in Pickering. The technician was professional, explained everything clearly, and didn’t try to upsell anything unnecessary.',
  },
  {
    name: 'Arun',
    initials: 'AR',
    color: '#6a1b9a',
    text: 'Great service from start to finish. Booking was simple, communication was clear, and they arrived exactly when they said they would. Got my battery replaced without having to leave my house in Ajax. Huge time saver.',
  },
];

type HomeIconName = 'shield' | 'lock' | 'pin' | 'clock' | 'card' | 'van' | 'phone' | 'laptop' | 'check' | 'close';

const HomeIcon: React.FC<{ name: HomeIconName; className?: string }> = ({ name, className }) => {
  const paths: Record<HomeIconName, React.ReactNode> = {
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>,
    lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
    pin: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
    clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
    card: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></>,
    van: <><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9m10 0h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62L18.3 9.38A1 1 0 0 0 17.52 9H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /></>,
    phone: <><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M12 18h.01" /></>,
    laptop: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M2 20h20" /></>,
    check: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
};

interface LandingPageProps {
  onCartClick?: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onCartClick }) => {
  const { items, updateCartItem } = useCart();
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [activeReviewPage, setActiveReviewPage] = useState(0);
  const [reviewsPerPage, setReviewsPerPage] = useState(() => window.matchMedia('(max-width: 640px)').matches ? 1 : 3);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isCartDismissed, setIsCartDismissed] = useState(false);
  const [isVehiclePickerOpen, setIsVehiclePickerOpen] = useState(false);
  const cartCount = getCartSelectionCount(items);

  useEffect(() => {
    if (isHeroPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % heroSlides.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [activeSlide, isHeroPaused]);

  useEffect(() => {
    const updateReviewsPerPage = () => setReviewsPerPage(window.matchMedia('(max-width: 640px)').matches ? 1 : 3);
    window.addEventListener('resize', updateReviewsPerPage);
    return () => window.removeEventListener('resize', updateReviewsPerPage);
  }, []);

  const reviewPages = Array.from({ length: Math.ceil(reviews.length / reviewsPerPage) }, (_, page) =>
    reviews.slice(page * reviewsPerPage, (page + 1) * reviewsPerPage)
  );
  const lastReviewPage = reviewPages.length - 1;

  useEffect(() => {
    setActiveReviewPage(page => Math.min(page, lastReviewPage));
  }, [lastReviewPage]);

  const showPreviousSlide = () => setActiveSlide(current => (current - 1 + heroSlides.length) % heroSlides.length);
  const showNextSlide = () => setActiveSlide(current => (current + 1) % heroSlides.length);
  const closeMenu = () => setMenuOpen(false);
  const closeVehiclePicker = useCallback(() => setIsVehiclePickerOpen(false), []);
  const openVehiclePicker = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    closeMenu();
    setIsVehiclePickerOpen(true);
  };
  const handleAddCar = (vehicle: SelectedVehicle, imageBase64: string | null) => {
    const selectedVehicle = { ...vehicle, imageBase64 };
    sessionStorage.setItem('autovivo_vehicle', JSON.stringify(selectedVehicle));
    const vehicleKey = vehicle.vin || `${vehicle.make}-${vehicle.model}-${vehicle.year}`;
    const existingCartItem = items.find(item => {
      const itemKey = item.vehicle.vin || `${item.vehicle.make}-${item.vehicle.model}-${item.vehicle.year}`;
      return itemKey === vehicleKey;
    });
    if (existingCartItem) {
      updateCartItem(existingCartItem.id, {
        ...existingCartItem,
        vehicle: { ...existingCartItem.vehicle, color: vehicle.color },
        imageBase64,
      });
    }
    setIsVehiclePickerOpen(false);
    navigate('/select-services', { state: { vehicle: selectedVehicle, imageBase64 } });
  };

  return (
    <div className="landing-page home-poc">
      <header className="landing-nav">
        <Link to="/" className="landing-logo" aria-label="AutoVivo home" onClick={closeMenu}>
          <img src="/autovivo/logo-web.webp" alt="AutoVivo" />
        </Link>
        <button
          className="landing-menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(open => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav className={`landing-links${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <a href="#hero" onClick={closeMenu}>Home</a>
          <a href="/autovivo-services.html" onClick={closeMenu}>Services</a>
          <a href="#process" onClick={closeMenu}>About</a>
          <a href="#reviews" onClick={closeMenu}>Reviews</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <Link className="landing-mobile-book" to="/select-vehicle" onClick={openVehiclePicker}>Book Now</Link>
        </nav>
        <Link className="landing-book-button" to="/select-vehicle" onClick={openVehiclePicker}>Book Now</Link>
      </header>

      <main>
        <section className="home-poc-hero" id="hero" aria-roledescription="carousel" aria-label="AutoVivo technicians at work">
          <div className="home-poc-hero-slides" aria-live="off">
            {heroSlides.map((slide, index) => (
              <figure
                className={`home-poc-hero-slide${index === activeSlide ? ' is-active' : ''}`}
                key={slide.wide}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${heroSlides.length}`}
                aria-hidden={index !== activeSlide}
              >
                <picture>
                  <source type="image/webp" media="(max-width: 768px)" srcSet={slide.tall} />
                  <img
                    src={slide.wide}
                    alt={slide.alt}
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                  />
                </picture>
              </figure>
            ))}
          </div>
          <div className="home-poc-hero-overlay" aria-hidden="true" />
          <div className="home-poc-hero-inner">
            <div className="home-poc-hero-copy">
              <div className="home-poc-hero-badge">
                <span aria-hidden="true" />
                Now Serving Your Area
              </div>
              <h1>Your Car.<br />Our Garage.<br /><span>Wherever You Are.</span></h1>
              <p>
                Professional auto repair and maintenance delivered right to your driveway, office,
                or wherever life takes you. No waiting rooms. No tow trucks. Just expert service,
                on your schedule.
              </p>
              <div className="home-poc-hero-actions">
                <Link className="home-poc-button home-poc-button-primary" to="/select-vehicle" onClick={openVehiclePicker}>Book Now</Link>
                <a className="home-poc-button home-poc-button-ghost" href="/autovivo-services.html">Services</a>
              </div>
              <div className="home-poc-hero-stats" aria-label="Key statistics">
                <a href="#reviews"><strong>2K<em>+</em></strong><span>Happy Clients</span></a>
                <a href="#reviews"><strong>98<em>%</em></strong><span>Satisfaction Rate</span></a>
                <a href="#reviews"><strong>5<em>★</em></strong><span>Avg. Rating</span></a>
              </div>
            </div>
          </div>
          <div className="home-poc-hero-controls">
            <button type="button" className="home-poc-hero-control" onClick={showPreviousSlide} aria-label="Previous photo">
              <span aria-hidden="true">‹</span>
            </button>
            <div className="home-poc-hero-dots" role="group" aria-label="Choose photo">
              {heroSlides.map((slide, index) => (
                <button
                  type="button"
                  className={`home-poc-hero-dot${index === activeSlide ? ' is-active' : ''}`}
                  key={slide.wide}
                  aria-label={`Show photo ${index + 1}`}
                  aria-current={index === activeSlide ? 'true' : undefined}
                  onClick={() => setActiveSlide(index)}
                ><span /></button>
              ))}
            </div>
            <button type="button" className="home-poc-hero-control" onClick={showNextSlide} aria-label="Next photo">
              <span aria-hidden="true">›</span>
            </button>
            <button
              type="button"
              className="home-poc-hero-control home-poc-hero-pause"
              onClick={() => setIsHeroPaused(paused => !paused)}
              aria-label={isHeroPaused ? 'Play slideshow' : 'Pause slideshow'}
              aria-pressed={isHeroPaused}
            >
              <span aria-hidden="true">{isHeroPaused ? '▶' : 'Ⅱ'}</span>
            </button>
          </div>
        </section>

        <div className="home-poc-trust-strip" role="list" aria-label="Trust indicators">
          {([
            ['shield', 'Licensed & Insured'],
            ['lock', 'Work Guaranteed'],
            ['pin', 'We Come to You'],
            ['clock', 'Same-Day Availability'],
            ['card', 'Transparent Pricing'],
          ] as Array<[HomeIconName, string]>).map(([icon, label]) => (
            <div className="home-poc-trust-item" role="listitem" key={label}>
              <HomeIcon name={icon} />
              <span>{label}</span>
            </div>
          ))}
        </div>

        <section className="home-poc-section home-poc-selling" id="services" aria-labelledby="selling-title">
          <div className="home-poc-section-inner">
            <div className="home-poc-section-header">
              <span className="home-poc-eyebrow">Why Auto Vivo</span>
              <h2 id="selling-title">Built Around <span>Your Life</span></h2>
              <p>We've completely reimagined the auto repair experience — because your time is valuable and your car deserves the best.</p>
            </div>
            <div className="home-poc-selling-grid">
              {([
                ['van', 'Mobile Auto Service', 'Skip the shop entirely. Our fully-equipped mobile units come directly to your home, office, or any location of your choosing — delivering the same quality repairs without the hassle.'],
                ['shield', 'Expert Technicians', 'Certified, experienced professionals handle everything from routine maintenance to complex diagnostics. Your vehicle is always in the hands of someone you can trust.'],
                ['phone', 'Simple & Easy Booking', 'Schedule your service in minutes with our streamlined online system. Choose your service, pick a time that works, and receive confirmation — no phone calls or hold music.'],
              ] as Array<[HomeIconName, string, string]>).map(([icon, title, description]) => (
                <article className="home-poc-selling-card" key={title}>
                  <span className="home-poc-selling-icon"><HomeIcon name={icon} /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-poc-section home-poc-process" id="process" aria-labelledby="process-title">
          <div className="home-poc-section-inner">
            <div className="home-poc-section-header">
              <span className="home-poc-eyebrow">Our Process</span>
              <h2 id="process-title">How It <span>Works</span></h2>
              <p>Four simple steps from booking to a fully serviced vehicle — right where you are.</p>
            </div>
            <div className="home-poc-process-grid">
              {([
                ['01', 'laptop', 'Book Online', 'Select your service and pick a date and time that fits your schedule — all done in minutes from any device.'],
                ['02', 'check', 'Secure Confirmation', 'Get booking confirmation with appointment details, technician information, and a transparent service quote.'],
                ['03', 'van', 'We Come to You', 'Your technician arrives at your chosen location, fully equipped and ready to work.'],
                ['04', 'shield', 'Complete Service', 'Sit back while we handle everything. Once complete, receive a full service report.'],
              ] as Array<[string, HomeIconName, string, string]>).map(([number, icon, title, description]) => (
                <article className="home-poc-process-step" key={number}>
                  <span className="home-poc-process-number">{number}</span>
                  <HomeIcon name={icon} />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-poc-section home-poc-compare" id="compare" aria-labelledby="compare-title">
          <div className="home-poc-section-inner">
            <div className="home-poc-section-header">
              <span className="home-poc-eyebrow">The Difference</span>
              <h2 id="compare-title">AutoVivo <span>vs.</span> The Old Way</h2>
              <p>Same expert repairs — without the drive, the wait, or the surprises.</p>
            </div>
            <div className="home-poc-compare-card">
              <div className="home-poc-compare-scroll">
                <div className="home-poc-compare-table" role="table" aria-label="AutoVivo compared with a traditional shop and dealership">
                  <div className="home-poc-compare-row home-poc-compare-head" role="row">
                    <span role="columnheader">Feature</span>
                    <span role="columnheader">AutoVivo</span>
                    <span role="columnheader">Traditional Shop</span>
                    <span role="columnheader">Dealership</span>
                  </div>
                  {([
                    ['Where it happens', 'At your home, office, or curb', 'You drive there and wait', 'Drive in, drop off, wait for a ride'],
                    ['Average wait', '0 min — we come to you', '30–90+ min in a waiting room', 'Often a full day or overnight hold'],
                    ['Pricing', 'Upfront, transparent quote', 'Estimate can change mid-service', 'Premium dealer labor rates'],
                    ['Booking', 'Online in under 2 minutes', 'Phone calls & hold music', 'Appointments booked out weeks'],
                    ['Technician', 'Certified specialist, every visit', "Whoever's on shift", 'Brand-certified, shared across bays'],
                    ['Availability', 'Same-day slots, most areas', 'Booked out for days', 'Tied to service department hours'],
                  ] as Array<[string, string, string, string]>).map(([feature, autovivo, shop, dealer]) => (
                    <div className="home-poc-compare-row" role="row" key={feature}>
                      <strong role="rowheader">{feature}</strong>
                      <span role="cell"><HomeIcon name="check" />{autovivo}</span>
                      <span role="cell"><HomeIcon name="close" />{shop}</span>
                      <span role="cell"><HomeIcon name="close" />{dealer}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="home-poc-compare-footnote">Estimates are based on typical shop and dealership service times. Your experience may vary.</p>
            <div className="home-poc-compare-cta"><Link className="home-poc-button home-poc-button-primary" to="/select-vehicle" onClick={openVehiclePicker}>Book Now</Link></div>
          </div>
        </section>

        <section className="home-poc-section home-poc-reviews" id="reviews" aria-labelledby="reviews-title">
          <div className="home-poc-reviews-inner">
            <div className="home-poc-reviews-header">
              <div className="home-poc-google-rating">
                <span className="home-poc-google-g" aria-hidden="true">G</span>
                <span className="home-poc-review-stars" aria-label="5 stars">★★★★★</span>
                <span>Rated 5.0 on Google</span>
              </div>
              <h2 id="reviews-title">Real Drivers,<br /><span>Real Results.</span></h2>
              <p>See what customers across Durham Region are saying about us.</p>
            </div>
            <div className="home-poc-review-carousel">
              <button
                className="home-poc-review-arrow"
                type="button"
                aria-label="Previous reviews"
                disabled={activeReviewPage === 0}
                onClick={() => setActiveReviewPage(page => Math.max(0, page - 1))}
              >‹</button>
              <div className="home-poc-review-window">
                <div className="home-poc-review-track" style={{ transform: `translateX(-${activeReviewPage * 100}%)` }}>
                  {reviewPages.map((page, pageIndex) => (
                    <div className="home-poc-review-page" key={pageIndex}>
                      {page.map(review => (
                        <article className="home-poc-review-card" key={review.name}>
                          <div className="home-poc-review-person">
                            <span style={{ backgroundColor: review.color }}>{review.initials}</span>
                            <div><strong>{review.name}</strong><small>Google Review</small></div>
                          </div>
                          <div className="home-poc-review-stars" aria-label="5 stars">★★★★★</div>
                          <p>“{review.text}”</p>
                        </article>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <button
                className="home-poc-review-arrow"
                type="button"
                aria-label="Next reviews"
                disabled={activeReviewPage === lastReviewPage}
                onClick={() => setActiveReviewPage(page => Math.min(lastReviewPage, page + 1))}
              >›</button>
            </div>
            <div className="home-poc-review-dots" role="tablist" aria-label="Review pages">
              {reviewPages.map((_, index) => (
                <button
                  className={activeReviewPage === index ? 'is-active' : ''}
                  type="button"
                  role="tab"
                  aria-label={`Page ${index + 1}`}
                  aria-selected={activeReviewPage === index}
                  key={index}
                  onClick={() => setActiveReviewPage(index)}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="home-poc-cta" id="booking" aria-labelledby="cta-title">
          <div className="home-poc-cta-ring" aria-hidden="true" />
          <div className="home-poc-cta-ring home-poc-cta-ring-outer" aria-hidden="true" />
          <div className="home-poc-cta-inner">
            <span className="home-poc-eyebrow">Ready to Get Started?</span>
            <h2 id="cta-title">Great Service<br />Starts With<br /><span>One Click.</span></h2>
            <p>Join drivers who've discovered a better way to take care of their vehicles. Book your first service today — it only takes a minute.</p>
            <Link className="home-poc-button home-poc-button-primary" to="/select-vehicle" onClick={openVehiclePicker}>Book Now</Link>
          </div>
        </section>
      </main>

      <AppFooter />

      <VehiclePickerModal
        isOpen={isVehiclePickerOpen}
        onClose={closeVehiclePicker}
        onAddCar={handleAddCar}
      />

      {cartCount > 0 && !isCartDismissed && (
        <div className="home-poc-floating-cart">
          <button type="button" className="home-poc-floating-cart-bubble" onClick={onCartClick}>
            <span className="home-poc-floating-cart-icon">
              <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="14" r="1" /><circle cx="13" cy="14" r="1" /><path d="M1 1h2l1.7 8.5a1 1 0 0 0 1 .8h7.1a1 1 0 0 0 1-.7L15 4H5" /></svg>
              <span>{cartCount}</span>
            </span>
            <span className="home-poc-floating-cart-text">
              <strong>Resume booking</strong>
              <span>You have {cartCount} item{cartCount === 1 ? '' : 's'} in cart</span>
            </span>
          </button>
          <button type="button" className="home-poc-floating-cart-dismiss" onClick={() => setIsCartDismissed(true)} aria-label="Dismiss cart prompt">
            <HomeIcon name="close" />
          </button>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
