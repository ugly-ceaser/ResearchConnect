// One place for navigation so the header and the mobile tab bar never drift apart.
export const NAV = {
  participant: {
    items: [
      { href: '/participant/browse', label: 'Browse Studies' },
      { href: '/participant/applications', label: 'My Applications' },
      { href: '/contact', label: 'Contact Us' },
    ],
    tabs: [
      { href: '/participant/browse', label: 'Browse' },
      { href: '/participant/applications', label: 'Applications' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  researcher: {
    items: [
      { href: '/researcher/dashboard', label: 'Dashboard' },
      { href: '/researcher/studies', label: 'My Studies' },
      { href: '/researcher/applications', label: 'Applications' },
      { href: '/contact', label: 'Contact Us' },
    ],
    tabs: [
      { href: '/researcher/dashboard', label: 'Dashboard' },
      { href: '/researcher/studies', label: 'Studies' },
      { href: '/researcher/applications', label: 'Applications' },
      { href: '/contact', label: 'Contact' },
    ],
  },
} as const;
