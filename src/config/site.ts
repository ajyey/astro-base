import type { SiteConfig } from './types.ts';

export const siteConfig = {
  name: 'Example Business',
  shortName: 'Example',
  url: 'https://example.com',
  description: 'Replace this description with a concise statement of what the business does and who it serves.',
  locale: 'en_US',
  contact: {
    email: 'hello@example.com',
    phone: '(555) 555-0100',
    address: {
      city: 'Example City',
      region: 'NJ',
      country: 'US',
    },
  },
  seo: {},
} satisfies SiteConfig;
