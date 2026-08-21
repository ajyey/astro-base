export interface PostalAddress {
  street?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
}

export interface SiteConfig {
  name: string;
  shortName?: string;
  url: string;
  description: string;
  locale: string;
  contact: {
    email?: string;
    phone?: string;
    address?: PostalAddress;
  };
  seo: {
    defaultImage?: string;
  };
}

export interface NavigationItem {
  label: string;
  href: string;
}
