import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Logo } from './ui/index.jsx';
import DeferredVideo from './DeferredVideo.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { HOME_FOR, PUBLIC_SECTION_LINKS, scrollToPublicSection } from '../lib/navigation.js';
import cabbageImage from '../../assets/ingredient-cabbage.webp';
import tomatoImage from '../../assets/ingredient-tomato.webp';
import lettuceImage from '../../assets/ingredient-lettuce.webp';
import carrotImage from '../../assets/ingredient-carrot.webp';
import potatoImage from '../../assets/ingredient-potato.webp';
import broccoliImage from '../../assets/ingredient-broccoli.webp';
import footerVideo from '../../assets/footer video.webm';
import './footer.css';

const copyrightYear = new Date().getFullYear();
const instagramUrl = 'https://www.instagram.com/repeato.online?hvrq=NG1vYm1rYXc2bDd4';
const linkedinUrl = 'https://www.linkedin.com/company/repeatoonline/posts/?feedView=all';
const fallingVegetables = [
  { name: 'Cabbage', image: cabbageImage, className: 'footer-vegetable--cabbage' },
  { name: 'Tomato', image: tomatoImage, className: 'footer-vegetable--tomato' },
  { name: 'Carrot', image: carrotImage, className: 'footer-vegetable--carrot' },
  { name: 'Potato', image: potatoImage, className: 'footer-vegetable--potato' },
  { name: 'Broccoli', image: broccoliImage, className: 'footer-vegetable--broccoli' },
  { name: 'Lettuce', image: lettuceImage, className: 'footer-vegetable--lettuce' },
];

function InstagramMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.8" cy="6.3" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkedInMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M5.2 7.7a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2ZM3.4 9h3.6v11H3.4zM9 9h3.5v1.5h.1c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.4 4.4 5.5V20h-3.6v-5.2c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V20H9z" />
    </svg>
  );
}

export default function Footer() {
  const footerRef = useRef(null);
  const { currentUser, authStatus } = useStore();
  const cta = currentUser ? HOME_FOR[currentUser.role] : authStatus === 'checking' ? '/app' : '/signup';
  const footerSections = [
    {
      title: 'Quick Links',
      links: [
        { name: 'Home', sectionId: 'top' },
        ...PUBLIC_SECTION_LINKS.map((section) => ({ name: section.label, sectionId: section.id })),
      ],
    },
    {
      title: 'For Customers',
      links: [
        { name: 'Login', path: '/login' },
        { name: currentUser || authStatus === 'checking' ? 'Open app' : 'Get Started', path: cta },
      ],
    },
    {
      title: 'Restaurant Partners',
      links: [
        { name: 'Partner With Us', path: '/signup?role=restaurant' },
        { name: 'Partner Login', path: '/login?role=restaurant' },
      ],
    },
  ];

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return undefined;
    if (!('IntersectionObserver' in window)) {
      footer.classList.add('is-animating');
      return () => footer.classList.remove('is-animating');
    }

    let isVisible = false;
    const updateAnimation = () => {
      footer.classList.toggle('is-animating', isVisible && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      updateAnimation();
    }, { rootMargin: '100px 0px' });
    const handleVisibilityChange = () => updateAnimation();

    observer.observe(footer);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <footer ref={footerRef} className="repeato-footer">
      <div className="footer-vegetable-layer" aria-hidden="true">
        {fallingVegetables.map((vegetable) => (
          <span className={`footer-vegetable ${vegetable.className}`} key={vegetable.name}>
            <img src={vegetable.image} alt="" draggable="false" decoding="async" loading="lazy" />
          </span>
        ))}
      </div>
      <div className="footer-video-accent" aria-hidden="true" />
      <div className="footer-video-wrap">
        <DeferredVideo
          className="footer-video"
          src={footerVideo}
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          controlsList="nopic"
          aria-label="Repeato footer video"
        >
          Your browser does not support the video tag.
        </DeferredVideo>
      </div>
      <div className="footer-container">
        <div className="footer-brand">
          <div className="footer-brand-logo">
            <Logo dark size="lg" className="footer-wordmark" />
          </div>
          <h4>Order. Earn. Repeat.</h4>
          <p>
            Enjoy your favourite food, discover restaurants, and earn exciting
            rewards on your orders.
          </p>
          <div className="footer-social">
            <a
              href={instagramUrl}
              aria-label="Instagram"
              target="_blank"
              rel="noreferrer"
            >
              <InstagramMark />
            </a>
            <a
              href={linkedinUrl}
              aria-label="LinkedIn"
              target="_blank"
              rel="noreferrer"
            >
              <LinkedInMark />
            </a>
          </div>
        </div>

        {footerSections.map((section) => (
          <div className="footer-section" key={section.title}>
            <h3>{section.title}</h3>
            <ul>
              {section.links.map((link) => (
                <li key={link.name}>
                  {link.sectionId ? (
                    <a
                      href={`#${link.sectionId}`}
                      onClick={(event) => {
                        event.preventDefault();
                        scrollToPublicSection(link.sectionId);
                      }}
                    >
                      {link.name}
                    </a>
                  ) : (
                    <Link to={link.path}>{link.name}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="footer-section footer-contact">
          <h3>Contact Us</h3>
          <p>
            <MapPin size={16} aria-hidden="true" />
            <span>Bengaluru, India</span>
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {copyrightYear} Repeato. All rights reserved.</p>
        <div className="footer-legal">
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
        </div>
      </div>
    </footer>
  );
}
