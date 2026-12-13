export const HOME_FOR = {
  customer: '/app',
  restaurant: '/restaurant',
  admin: '/admin',
};

export const PUBLIC_SECTION_LINKS = [
  { label: 'Features', id: 'features' },
  { label: 'How it works', id: 'how' },
  { label: 'For Restaurants', id: 'restaurants' },
  { label: 'Demo', id: 'demo' },
];

export function scrollToPublicSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
