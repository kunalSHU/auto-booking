import React from 'react';
import '../styles/AppFooter.css';

// Footer styled after the AutoVivo POC footer. Content (links, socials, copy) is unchanged.
// Styles live in src/styles/AppFooter.css under .av-footer.

const InstagramIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
  </svg>
);

const FacebookIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
  </svg>
);

const TikTokIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
  </svg>
);

const XIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const AppFooter: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const socialIcons = [
    { label: 'IG', name: 'Instagram', icon: <InstagramIcon />, link: 'https://www.instagram.com/autovivocanada/' },
    { label: 'TT', name: 'TikTok', icon: <TikTokIcon />, link: '#' }, // TODO: add TikTok URL
    { label: 'X', name: 'X (formerly Twitter)', icon: <XIcon />, link: '#' },
    { label: 'FB', name: 'Facebook', icon: <FacebookIcon />, link: 'https://www.facebook.com/profile.php?id=61592779245894' },
  ];

  const siteMap = [
    { label: 'Home', href: '/#hero' },
    { label: 'Services', href: '/#services' },
    { label: 'Gallery', href: '#' }, // TODO: no gallery page yet
    { label: 'About', href: '/#process' },
    { label: 'Reviews', href: '/#reviews' },
    { label: 'Contact', href: '/#contact' },
  ];

  // TODO: these pages don't exist yet
  const legalLinks = [
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms', href: '#' },
    { label: 'Cancellation Policy', href: '#' },
  ];

  const phoneNumber = '+16478784425';

  return (
    <footer className="av-footer" id="contact">
      <div className="av-footer-inner">
        <div className="av-footer-grid">

          {/* Column 1: Brand */}
          <div>
            <img src="/autovivo/logo-web.webp" alt="AutoVivo" className="av-footer-logo" />
            <p className="av-footer-tagline">
              Professional mobile auto repair and maintenance — delivered directly to your doorstep.
              Wherever you are, we've got you covered.
            </p>
            <nav aria-label="Social media links">
              <div className="av-footer-social">
                {socialIcons.map((social) => (
                  <a
                    key={social.label}
                    href={social.link}
                    aria-label={social.name}
                    className="av-social-link"
                    target={social.link === '#' ? undefined : '_blank'}
                    rel={social.link === '#' ? undefined : 'noopener noreferrer'}
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            </nav>
          </div>

          {/* Column 2: Site Map */}
          <div>
            <p className="av-footer-col-title">Site Map</p>
            <nav aria-label="Footer site map">
              <ul className="av-footer-links">
                {siteMap.map((item) => (
                  <li key={item.label}>
                    <a href={item.href}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Column 3: Get In Touch */}
          <div>
            <p className="av-footer-col-title">Get In Touch</p>
            <ul className="av-footer-links">
              <li>
                <a href={`tel:${phoneNumber}`} className="phone-link">+1 (647) 878-4425</a>
              </li>
              <li>
                <a href="mailto:autovivohq@gmail.com">autovivohq@gmail.com</a>
              </li>
              <li><span>50 Upper Rouge Trail, Scarborough, ON M1B 6K4</span></li>
              <li><span>{'Mon – Sat \u00a0·\u00a0 7am – 7pm'}</span></li>
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="av-footer-bottom">
          <p className="av-footer-copy">© {currentYear} Auto Vivo. All rights reserved.</p>
          <nav aria-label="Legal links">
            <div className="av-footer-legal">
              {legalLinks.map((link, i) => (
                <React.Fragment key={link.label}>
                  {i > 0 && <span>·</span>}
                  <a href={link.href}>{link.label}</a>
                </React.Fragment>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default AppFooter;
