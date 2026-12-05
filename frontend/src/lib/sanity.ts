// Everything Sanity-related that more than one page needs: the image URL
// builder, the hand-written types and the GROQ queries.
//
// Queries used inside `getStaticPaths()` MUST live here (or inside the
// function) — Astro hoists `getStaticPaths()` into its own module scope, so a
// `const` declared in a page's frontmatter is not visible in there.

import { sanityClient } from 'sanity:client';
import {
  createImageUrlBuilder,
  type ImageUrlBuilder,
  type SanityImageSource,
} from '@sanity/image-url';
import groq from 'groq';
import type { PortableTextBlock } from '@portabletext/types';

/* ------------------------------------------------------------------ *
 * Images
 * ------------------------------------------------------------------ */

const builder = createImageUrlBuilder(sanityClient);

/** Usage: urlFor(image).width(800).height(1000).fit('crop').url() */
export const urlFor = (source: SanityImageSource) => builder.image(source);

type ResponsiveOptions = {
  /** Candidate widths for the srcset, ascending. */
  widths: number[];
  /**
   * Force a width/height ratio (e.g. 4 / 5). Sanity crops around the hotspot
   * the editor picked in the Studio. Leave out to keep the natural ratio.
   */
  ratio?: number;
  quality?: number;
};

/**
 * Builds a `src` + `srcset` pair for a Sanity image. `auto('format')` lets
 * Sanity's CDN serve AVIF/WebP to browsers that support them.
 */
export function responsiveImage(source: SanityImageSource, options: ResponsiveOptions) {
  const { widths, ratio, quality } = options;
  const build = (w: number): ImageUrlBuilder => {
    let b = urlFor(source).width(w).auto('format');
    if (ratio) b = b.height(Math.round(w / ratio)).fit('crop');
    if (quality) b = b.quality(quality);
    return b;
  };
  const largest = widths[widths.length - 1];
  return {
    src: build(largest).url(),
    srcset: widths.map((w) => `${build(w).url()} ${w}w`).join(', '),
  };
}

/**
 * Width / height of an image *as displayed*, i.e. after the crop the editor
 * set in the Studio. Used for `aspect-ratio` so masonry never jumps while
 * images load.
 */
export function displaySize(image: SanityImageWithMeta) {
  const { width, height } = image.asset.metadata.dimensions;
  const crop = image.crop;
  return {
    width: Math.round(width * (1 - (crop ? crop.left + crop.right : 0))),
    height: Math.round(height * (1 - (crop ? crop.top + crop.bottom : 0))),
  };
}

/* ------------------------------------------------------------------ *
 * Types
 * ------------------------------------------------------------------ */

export type SanityImage = {
  _key?: string;
  asset: { _ref: string };
  alt?: string;
  caption?: string;
  hotspot?: { x: number; y: number; width: number; height: number };
  crop?: { top: number; bottom: number; left: number; right: number };
};

/**
 * Same thing with the asset reference resolved (`asset->`) so we get the
 * pixel dimensions and the LQIP (a ~1kb base64 blur Sanity generated on upload).
 * `urlFor()` accepts either shape.
 */
export type SanityImageWithMeta = Omit<SanityImage, 'asset'> & {
  asset: {
    _id: string;
    metadata: {
      lqip?: string;
      dimensions: { width: number; height: number; aspectRatio: number };
    };
  };
};

export type NavData = {
  categories: {
    _id: string;
    title: string;
    slug: string;
    order?: number;
    count: number;
    coverImage?: SanityImage;
  }[];
  albums: { _id: string; title: string; slug: string; order?: number; count: number }[];
};

export type FeaturedItem = {
  _id: string;
  _type: 'category' | 'album';
  title: string;
  slug: string;
  coverImage?: SanityImage;
  /** albums in the category, or photos in the album */
  count: number;
  /** only for albums: the category slug, if it has one */
  category?: string;
};

export type SiteSettings = {
  title?: string;
  tagline?: string;
  location?: string;
  /** One of these is picked at random on every visit to the front page. */
  heroImages?: SanityImageWithMeta[];
  statement?: string;
  featured?: FeaturedItem[];
  aboutHeading?: string;
  aboutBody?: PortableTextBlock[];
  portrait?: SanityImageWithMeta;
  devHeading?: string;
  devIntro?: string;
  email?: string;
  phone?: string;
  github?: string;
  instagram?: string;
  linkedin?: string;
  showDevelopment?: boolean;
};

export type AlbumListItem = {
  _id: string;
  title: string;
  slug: string;
  date?: string;
  yearLabel?: string;
  imageCount: number;
  coverImage?: SanityImageWithMeta;
};

export type CategoryWithAlbums = {
  _id: string;
  title: string;
  slug: string;
  kicker?: string;
  description?: string;
  albums: AlbumListItem[];
};

export type Album = {
  _id: string;
  title: string;
  slug: string;
  date?: string;
  yearLabel?: string;
  /** Plain text; paragraphs separated by blank lines. */
  description?: string;
  images: SanityImageWithMeta[];
  category?: { title: string; slug: string };
};

export type DevProject = {
  _id: string;
  name: string;
  description?: string;
  stack?: string;
  url?: string;
};

export type CvJob = {
  _key: string;
  role: string;
  organisation?: string;
  startDate: string;
  /** Empty means "present". */
  endDate?: string;
  note?: string;
  highlights?: string[];
};

export type Cv = {
  location?: string;
  /** URL of the uploaded PDF. */
  pdfUrl?: string;
  experience?: CvJob[];
  earlier?: { dates?: string; text?: string };
  skills?: { _key: string; area: string; items?: string }[];
  education?: { _key: string; title: string; dates?: string; description?: string }[];
  certifications?: string[];
  languages?: { _key: string; name: string; level?: string }[];
};

/** "2019 — 2024" if the editor set a label, otherwise the year of the date. */
export function albumYear(album: { date?: string; yearLabel?: string }) {
  if (album.yearLabel) return album.yearLabel;
  if (album.date) return String(new Date(album.date).getFullYear());
  return undefined;
}

/* ------------------------------------------------------------------ *
 * Queries
 *
 * GROQ cheat-sheet:
 *   *[ ... ]        filter every document in the dataset
 *   { a, b }        projection: pick only these fields
 *   "x": expr       rename / compute a field
 *   field->         follow a reference and inline the referenced document
 *   $foo            parameter passed as the 2nd arg to client.fetch()
 *   ^               the enclosing document, inside a nested filter
 *   [0]             first result (turns the array into a single object)
 * ------------------------------------------------------------------ */

// Reused fragments. Plain strings so they can be interpolated into the
// template literals below.

// A category's own cover, or failing that the cover of its newest album.
const CATEGORY_COVER = /* groq */ `
  coalesce(
    coverImage,
    *[_type == "album" && references(^._id) && defined(coverImage)] | order(date desc)[0].coverImage
  )
`;

const IMAGE_META = `
  _key,
  alt,
  caption,
  crop,
  hotspot,
  asset->{
    _id,
    metadata { lqip, dimensions { width, height, aspectRatio } }
  }
`;

/**
 * The singleton settings document. `_id` is fixed by the Studio structure,
 * so we can look it up directly instead of filtering on `_type`.
 */
export const SETTINGS_QUERY = groq`
  *[_id == "siteSettings"][0] {
    title,
    tagline,
    location,
    heroImages[] { ${IMAGE_META} },
    statement,
    featured[]-> {
      _id,
      _type,
      title,
      "slug": slug.current,
      _type == "category" => {
        "coverImage": ${CATEGORY_COVER},
        "count": count(*[_type == "album" && references(^._id)])
      },
      _type == "album" => {
        "coverImage": coalesce(coverImage, images[0]),
        "count": count(images),
        "category": category->slug.current
      }
    },
    aboutHeading,
    aboutBody,
    portrait { ${IMAGE_META} },
    devHeading,
    devIntro,
    showDevelopment,
    email,
    phone,
    github,
    instagram,
    linkedin
  }
`;

/**
 * Everything the sidebar needs: categories that have at least one album,
 * plus standalone albums (no category) that get their own nav entry.
 * They share one `order` number space and are merged in lib/site.ts.
 */
export const NAV_QUERY = groq`{
  "categories": *[
    _type == "category"
    && defined(slug.current)
    && count(*[_type == "album" && references(^._id)]) > 0
  ] | order(order asc, title asc) {
    _id,
    title,
    "slug": slug.current,
    order,
    "count": count(*[_type == "album" && references(^._id)]),
    "coverImage": ${CATEGORY_COVER}
  },
  "albums": *[
    _type == "album"
    && !defined(category)
    && defined(slug.current)
  ] | order(order asc, title asc) {
    _id,
    title,
    "slug": slug.current,
    order,
    "count": count(images)
  }
}`;

/** One category with its albums, newest first. Used by /[category]. */
export const CATEGORY_QUERY = groq`
  *[_type == "category" && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
    kicker,
    description,
    "albums": *[_type == "album" && references(^._id)] | order(date desc, title asc) {
      _id,
      title,
      "slug": slug.current,
      date,
      yearLabel,
      "imageCount": count(images),
      // Fall back to the first picture when no cover was chosen.
      "coverImage": coalesce(coverImage, images[0]) { ${IMAGE_META} }
    }
  }
`;

/** One album inside a category, identified by BOTH slugs. */
export const ALBUM_QUERY = groq`
  *[_type == "album"
    && slug.current == $album
    && category._ref in *[_type == "category" && slug.current == $category]._id
  ][0] {
    _id,
    title,
    "slug": slug.current,
    date,
    yearLabel,
    description,
    images[] { ${IMAGE_META} },
    category->{ title, "slug": slug.current }
  }
`;

/** A standalone album (no category), living at /[slug]. */
export const STANDALONE_ALBUM_QUERY = groq`
  *[_type == "album" && !defined(category) && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
    date,
    yearLabel,
    description,
    images[] { ${IMAGE_META} }
  }
`;

/**
 * Used by getStaticPaths in [category]/[album].astro.
 * Returns exactly the shape Astro wants: an array of { params: {...} }.
 */
export const ALBUM_PATHS_QUERY = groq`
  *[_type == "album" && defined(slug.current) && category._ref in *[_type == "category" && defined(slug.current)]._id] {
    "params": {
      "category": category->slug.current,
      "album": slug.current
    }
  }
`;

/**
 * Used by getStaticPaths in [slug].astro, which serves both categories
 * (/concerts) and standalone albums (/freedom-is-a-landscape).
 */
export const SLUG_PATHS_QUERY = groq`{
  "categories": *[_type == "category" && defined(slug.current)] { "slug": slug.current },
  "albums": *[_type == "album" && !defined(category) && defined(slug.current)] { "slug": slug.current }
}`;

export const DEV_PROJECTS_QUERY = groq`
  *[_type == "devProject"] | order(order asc, name asc) {
    _id,
    name,
    description,
    stack,
    url
  }
`;

/** The CV singleton shown on the Development page. Jobs newest first. */
export const CV_QUERY = groq`
  *[_id == "cv"][0] {
    location,
    "pdfUrl": pdf.asset->url,
    "experience": experience[] | order(startDate desc),
    earlier,
    skills,
    education,
    certifications,
    languages
  }
`;
