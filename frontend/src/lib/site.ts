// Site-wide data every page needs (settings + navigation), fetched once per
// build and shared by the layout. Falls back to sensible defaults so the site
// still builds before the Studio has been filled in.

import { sanityClient } from 'sanity:client';
import {
  NAV_QUERY,
  SETTINGS_QUERY,
  type NavData,
  type SanityImage,
  type SiteSettings,
} from './sanity';

export const DEFAULTS = {
  title: 'Şadan Ekdemir',
  tagline: 'Photographer & Developer',
  email: 'sekdemir@gmail.com',
  aboutHeading: 'Behind the camera',
  devHeading: 'Web & app development',
};

export type NavItem = {
  kind: 'category' | 'album' | 'page';
  title: string;
  href: string;
  /** albums in a category / photos in an album; used by the home-page fallback */
  count?: number;
  coverImage?: SanityImage;
};

export type SiteIdentity = {
  title: string;
  tagline: string;
  location?: string;
  email?: string;
  github?: string;
  instagram?: string;
  linkedin?: string;
};

export type SiteData = {
  settings: SiteSettings | null;
  nav: NavItem[];
  site: SiteIdentity;
};

// Fixed pages appended after the Sanity-driven items.
const STATIC_NAV: NavItem[] = [
  { kind: 'page', title: 'Development', href: '/development' },
  { kind: 'page', title: 'About', href: '/about' },
];

function buildNav({ categories, albums }: NavData, settings: SiteSettings | null): NavItem[] {
  const entries = [
    ...categories.map((c) => ({
      order: c.order,
      title: c.title,
      item: {
        kind: 'category' as const,
        title: c.title,
        href: `/${c.slug}`,
        count: c.count,
        coverImage: c.coverImage,
      },
    })),
    ...albums.map((a) => ({
      order: a.order,
      title: a.title,
      item: { kind: 'album' as const, title: a.title, href: `/${a.slug}`, count: a.count },
    })),
  ];
  // Items without an order go last, alphabetically.
  entries.sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.title.localeCompare(b.title),
  );

  const staticNav = STATIC_NAV.filter((item) => item.href !== '/development' || settings?.showDevelopment !== false )
  return [...entries.map((e) => e.item), ...staticNav];
}

async function loadSiteData(): Promise<SiteData> {
  const [settings, navData] = await Promise.all([
    sanityClient.fetch<SiteSettings | null>(SETTINGS_QUERY),
    sanityClient.fetch<NavData>(NAV_QUERY),
  ]);

  return {
    settings,
    nav: buildNav(navData, settings),
    site: {
      title: settings?.title || DEFAULTS.title,
      tagline: settings?.tagline || DEFAULTS.tagline,
      location: settings?.location,
      email: settings?.email || DEFAULTS.email,
      github: settings?.github,
      instagram: settings?.instagram,
      linkedin: settings?.linkedin,
    },
  };
}

let cached: Promise<SiteData> | undefined;

/**
 * In production the result is memoised for the whole build (one fetch instead
 * of one per page). In dev it is fetched per request so Studio edits show up
 * without restarting the server.
 */
export function getSiteData(): Promise<SiteData> {
  if (!import.meta.env.PROD) return loadSiteData();
  cached ??= loadSiteData();
  return cached;
}
