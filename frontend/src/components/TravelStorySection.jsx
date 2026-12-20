import { useEffect, useRef } from 'react';
import './TravelStorySection.css';
import burgerPhoto from '../../assets/story-burger.webp';
import saladPhoto from '../../assets/story-salad.webp';
import grillPhoto from '../../assets/story-grill.webp';
import sandwichPhoto from '../../assets/story-sandwich.webp';
import pizzaPhoto from '../../assets/story-pizza.webp';
import cabbageImage from '../../assets/ingredient-cabbage.webp';
import tomatoImage from '../../assets/ingredient-tomato.webp';
import cheeseImage from '../../assets/ingredient-cheese.webp';
import lettuceImage from '../../assets/ingredient-lettuce.webp';
import alooTikkiImage from '../../assets/ingredient-aloo-tikki.svg';

const floatingIngredientsBack = [
  { name: 'cabbage', image: cabbageImage, alt: 'Fresh cabbage', className: 'travel-story__ingredient--cabbage' },
  { name: 'cheese', image: cheeseImage, alt: 'Cheese slice', className: 'travel-story__ingredient--cheese' },
  { name: 'lettuce', image: lettuceImage, alt: 'Fresh lettuce leaf', className: 'travel-story__ingredient--lettuce' },
];

const floatingIngredientsFront = [
  { name: 'tomato', image: tomatoImage, alt: 'Fresh tomato', className: 'travel-story__ingredient--tomato' },
  { name: 'aloo-tikki', image: alooTikkiImage, alt: 'Golden aloo tikki', className: 'travel-story__ingredient--tikki' },
];

const stories = [
  { label: 'THE ALL-DAY CLASSIC', title: 'Big flavour, no detours.', image: burgerPhoto, alt: 'Juicy grilled burger with fresh toppings', rotation: '-4deg' },
  { label: 'FRESH FROM THE FIELD', title: 'A little greener on the go.', image: saladPhoto, alt: 'Colourful fresh salad bowl', rotation: '3deg' },
  { label: 'MADE FOR THE MOMENT', title: 'Fire-kissed and ready to roll.', image: grillPhoto, alt: 'Freshly grilled food ready to share', rotation: '-2deg' },
  { label: 'LUNCH, SORTED', title: 'Good things between two slices.', image: sandwichPhoto, alt: 'Toasted sandwich filled with fresh ingredients', rotation: '4deg' },
  { label: 'ALWAYS ROOM TO SHARE', title: 'Your next favourite, en route.', image: pizzaPhoto, alt: 'Fresh pizza with colourful toppings', rotation: '-3deg' },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function TravelStorySection() {
  const sectionRef = useRef(null);
  const headingRef = useRef(null);
  const routeGlowRef = useRef(null);
  const routeRef = useRef(null);
  const planeRef = useRef(null);
  const cardRefs = useRef([]);

  const renderIngredients = (ingredients) => ingredients.map((ingredient) => (
    <img
      key={ingredient.name}
      className={`travel-story__ingredient ${ingredient.className}`}
      src={ingredient.image}
      alt={ingredient.alt}
      draggable="false"
      decoding="async"
      loading="lazy"
      width="180"
      height="180"
    />
  ));

  useEffect(() => {
    const section = sectionRef.current;
    const heading = headingRef.current;
    const routeGlow = routeGlowRef.current;
    const route = routeRef.current;
    const plane = planeRef.current;
    if (!section || !heading || !routeGlow || !route || !plane) return undefined;

    const cards = cardRefs.current.filter(Boolean);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const simplifiedMotion = reducedMotion || window.matchMedia('(max-width: 767px)').matches;
    if (simplifiedMotion) {
      section.style.setProperty('--heading-reveal', '100%');
      cards.forEach((card) => card.classList.add('is-visible'));
      return undefined;
    }

    let frame = 0;
    let routeLength = 0;

    const updateRouteOrigin = () => {
      const sectionBounds = section.getBoundingClientRect();
      const headingBounds = heading.getBoundingClientRect();
      const scale = Math.max(1.1, Math.min(3.2, 960 / section.clientWidth));
      const horizontalScale = section.clientWidth / 1000;
      const verticalScale = section.clientHeight / 2200;
      const planeRadius = 24 * horizontalScale * scale;
      const startX = clamp(
        (headingBounds.right - sectionBounds.left + planeRadius + 12) / horizontalScale,
        0,
        1000,
      );
      const startY = clamp(
        (headingBounds.top + headingBounds.height / 2 - sectionBounds.top) / verticalScale,
        0,
        2200,
      );
      const path = `M ${startX} ${startY} C ${startX} ${startY + 150} 240 440 168 560 S 402 755 756 900 S 589 1120 206 1278 S 341 1515 730 1660 S 529 1910 184 2070`;
      route.setAttribute('d', path);
      routeGlow.setAttribute('d', path);
      routeLength = route.getTotalLength();
    };

    updateRouteOrigin();

    const updateScrollProgress = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const scrollableDistance = Math.max(section.offsetHeight + window.innerHeight, 1);
      const progress = clamp((window.innerHeight - rect.top) / scrollableDistance, 0, 1);
      const revealProgress = clamp(progress / 0.3, 0, 1);
      section.style.setProperty('--heading-reveal', `${revealProgress * 100}%`);

      const pointOnRoute = route.getPointAtLength(routeLength * progress);
      const nextPoint = route.getPointAtLength(Math.min(routeLength, routeLength * progress + 2));
      const angle = Math.atan2(nextPoint.y - pointOnRoute.y, nextPoint.x - pointOnRoute.x) * (180 / Math.PI);
      const scale = Math.max(1.1, Math.min(3.2, 960 / section.clientWidth));
      plane.setAttribute(
        'transform',
        `translate(${pointOnRoute.x} ${pointOnRoute.y}) rotate(${angle}) scale(${scale})`,
      );
      route.style.strokeDashoffset = `${-progress * 36}`;
    };

    const requestScrollUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateScrollProgress);
    };
    const handleResize = () => {
      updateRouteOrigin();
      requestScrollUpdate();
    };

    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.18 })
      : null;

    if (observer) cards.forEach((card) => observer.observe(card));
    else cards.forEach((card) => card.classList.add('is-visible'));

    let sectionVisible = true;
    const visibilityObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
        sectionVisible = entry.isIntersecting;
        if (sectionVisible) requestScrollUpdate();
      }, { rootMargin: '250px 0px' })
      : null;
    const requestVisibleScrollUpdate = () => {
      if (sectionVisible) requestScrollUpdate();
    };
    visibilityObserver?.observe(section);

    window.addEventListener('scroll', requestVisibleScrollUpdate, { passive: true });
    window.addEventListener('resize', handleResize);
    if (sectionVisible) requestScrollUpdate();

    return () => {
      window.removeEventListener('scroll', requestVisibleScrollUpdate);
      window.removeEventListener('resize', handleResize);
      if (frame) window.cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
      if (visibilityObserver) visibilityObserver.disconnect();
    };
  }, []);

  return (
    <section ref={sectionRef} className="travel-story" aria-labelledby="travel-story-title">
      <svg className="travel-story__wave travel-story__wave--top" viewBox="0 0 1440 210" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H1440V86C1270 166 1192 32 1027 84C861 137 817 197 642 129C468 62 400 40 242 112C139 159 76 129 0 93V0Z" fill="#FFF2D6" />
      </svg>
      <svg className="travel-story__route-layer" viewBox="0 0 1000 2200" preserveAspectRatio="none" aria-hidden="true">
        <path
          ref={routeGlowRef}
          className="travel-story__route-glow"
          d="M500 230C500 380 240 440 168 560S402 755 756 900S589 1120 206 1278S341 1515 730 1660S529 1910 184 2070"
          fill="none"
        />
        <path
          ref={routeRef}
          className="travel-story__route"
          d="M500 230C500 380 240 440 168 560S402 755 756 900S589 1120 206 1278S341 1515 730 1660S529 1910 184 2070"
          fill="none"
        />
      </svg>
      <svg className="travel-story__plane-layer" viewBox="0 0 1000 2200" preserveAspectRatio="none" aria-hidden="true">
        <g ref={planeRef} className="travel-story__plane">
          <defs>
            <linearGradient id="travel-plane-body" x1="-24" y1="0" x2="24" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F4511E" />
              <stop offset="1" stopColor="#FF7A00" />
            </linearGradient>
          </defs>
          <circle r="25" fill="#FFF2D6" stroke="#7B3A08" strokeOpacity="0.14" />
          <path
            d="M23 0L6-5L0-19Q-1-21-4-20L-7-4L-20-8Q-23-9-24-6L-23-2L-17 0L-23 2L-24 6Q-23 9-20 8L-7 4L-4 20Q-1 21 0 19L6 5Z"
            fill="url(#travel-plane-body)"
            stroke="#7B3A08"
            strokeLinejoin="round"
            strokeWidth="0.8"
          />
          <path d="M-15 0H15" stroke="#FFF2D6" strokeLinecap="round" strokeOpacity="0.78" strokeWidth="1.1" />
          <circle cx="2" cy="-1.7" r="1.15" fill="#FFF2D6" />
          <circle cx="7" cy="-1.25" r="1.05" fill="#FFF2D6" />
          <circle cx="12" cy="-0.8" r="0.95" fill="#FFF2D6" />
        </g>
      </svg>

      <div className="travel-story__content">
        <header className="travel-story__header">
          <span ref={headingRef} className="travel-story__eyebrow">JOGEAT ON THE MOVE</span>
          <div className="travel-story__headline-scene">
            <div className="travel-story__ingredient-layer travel-story__ingredient-layer--back" aria-hidden="true">
              {renderIngredients(floatingIngredientsBack)}
            </div>
            <h2 id="travel-story-title" className="travel-story__heading">
              <span className="travel-story__heading-base" aria-hidden="true">
                <span>QUALITY THAT</span>
                <span>TRAVELS WITH YOU</span>
              </span>
              <span className="travel-story__heading-fill" aria-hidden="true">
                <span>QUALITY THAT</span>
                <span>TRAVELS WITH YOU</span>
              </span>
              <span className="sr-only">Quality that travels with you</span>
            </h2>
            <div className="travel-story__ingredient-layer travel-story__ingredient-layer--front" aria-hidden="true">
              {renderIngredients(floatingIngredientsFront)}
            </div>
          </div>
          <p className="travel-story__intro">Good food has a way of making every journey better.</p>
        </header>

        <div className="travel-story__cards">
          {stories.map((story, index) => (
            <article
              key={story.label}
              ref={(node) => { cardRefs.current[index] = node; }}
              className={`travel-story__card travel-story__card--${index + 1}`}
              style={{ '--card-rotation': story.rotation, '--float-delay': `${index * -0.8}s` }}
            >
              <span className="travel-story__tag">{story.label}</span>
              <figure className="travel-story__figure">
                <img
                  src={story.image}
                  alt={story.alt}
                  loading="lazy"
                  decoding="async"
                  width="900"
                  height="675"
                />
              </figure>
              <h3>{story.title}</h3>
            </article>
          ))}
        </div>
      </div>

      <svg className="travel-story__wave travel-story__wave--bottom" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 112C171 21 250 177 426 111S734 20 907 96S1198 180 1324 103C1375 72 1412 75 1440 83V220H0V112Z" fill="#FFF2D6" />
      </svg>
    </section>
  );
}
