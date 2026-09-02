// A small shared module for everything Sanity-related that more than one page needs.
//
// WHY THIS FILE EXISTS (two reasons):
//
// 1. `urlFor()` — Sanity does not store image URLs, it stores *references*
//    (e.g. "image-1f5437...-1477x984-jpg"). You turn that reference into a real
//    URL with @sanity/image-url, and you get to ask for a size/format on the fly.
//
// 2. Queries used inside `getStaticPaths()` MUST NOT live in a page's frontmatter.
//    Astro hoists `getStaticPaths()` into its own module scope, so a `const` you
//    declared above it in the same .astro file is NOT visible inside it. Importing
//    from a plain .ts file like this one always works.

import { sanityClient } from 'sanity:client';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import groq from 'groq';

// The builder reads projectId/dataset straight off the client, so there is
// nothing to configure twice.
const builder = createImageUrlBuilder(sanityClient);

/**
 * Usage: urlFor(album.coverImage).width(800).height(1000).fit('crop').url()
 *
 * `.fit('crop')` combined with `options: { hotspot: true }` on the schema field
 * means Sanity crops around the hotspot the editor picked in the Studio, instead
 * of blindly cropping the centre.
 */
export const urlFor = (source: SanityImageSource) => builder.image(source);

/* ------------------------------------------------------------------ *
 * Types
 *
 * Hand-written for now so you can see the shape. Later you can generate
 * these automatically from your schema + queries with Sanity TypeGen
 * (`npx sanity typegen generate`) — that is the grown-up version of this.
 * ------------------------------------------------------------------ */

export type SanityImage = {
  _key?: string;
  asset: { _ref: string };
  alt?: string;
  caption?: string;
  // present when the editor set a hotspot/crop in the Studio
  hotspot?: { x: number; y: number; width: number; height: number };
  crop?: { top: number; bottom: number; left: number; right: number };
};

/**
 * The same thing, but with the asset reference RESOLVED (`asset->`) so we get
 * the image's real pixel dimensions. Sanity computes this metadata at upload
 * time and stores it on the asset document — you never have to measure
 * anything yourself, you just have to ask for it in the projection.
 *
 * `urlFor()` still works on this shape: the builder accepts either an
 * unresolved `asset._ref` or a resolved `asset._id`.
 */
export type SanityImageWithMeta = Omit<SanityImage, 'asset'> & {
  asset: {
    _id: string;
    metadata: {
      // lqip = "Low Quality Image Placeholder": a tiny base64 blur of the photo,
      // ~1kb, that Sanity generated on upload. Handy as a background while the
      // real file downloads.
      lqip?: string;
      dimensions: { width: number; height: number; aspectRatio: number };
    };
  };
};

export type Category = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
};

export type AlbumListItem = {
  _id: string;
  title: string;
  slug: string;
  date?: string;
  coverImage?: SanityImage;
  imageCount: number;
};

export type Album = {
  _id: string;
  title: string;
  slug: string;
  date?: string;
  images: SanityImageWithMeta[];
  category: { title: string; slug: string };
};

/* ------------------------------------------------------------------ *
 * Queries
 * ------------------------------------------------------------------ */

// GROQ cheat-sheet for what you'll see below:
//   *[ ... ]        -> filter every document in the dataset
//   { a, b }        -> "projection": pick only these fields (keeps payloads small)
//   "x": expr       -> rename/compute a field
//   field->         -> FOLLOW a reference and inline the referenced document
//   $foo            -> a parameter you pass as the 2nd arg to client.fetch()
//   | order(...)    -> sort
//   [0]             -> take the first result (turns an array into a single object)
//   count(...)      -> length of an array
//
// NOTE the `"slug": slug.current` trick: in Sanity a slug is an object
// `{_type: 'slug', current: 'korn'}`. Flattening it in the query means your
// templates can just write `album.slug` instead of `album.slug.current`.

/** Every category that actually has at least one album. Used by /photos. */
export const CATEGORIES_QUERY = groq`
  *[_type == "category" && count(*[_type == "album" && references(^._id)]) > 0]
    | order(title asc) {
      _id,
      title,
      "slug": slug.current,
      description
    }
`;

/**
 * All albums belonging to one category, newest first.
 * `category->slug.current` means: follow the reference, then read its slug.
 */
export const ALBUMS_IN_CATEGORY_QUERY = groq`
  *[_type == "album" && category->slug.current == $category]
    | order(date desc) {
      _id,
      title,
      "slug": slug.current,
      date,
      coverImage,
      "imageCount": count(images)
    }
`;

/** One single album, identified by BOTH slugs so the URL has to match fully. */
export const ALBUM_QUERY = groq`
  *[_type == "album"
    && slug.current == $album
    && category->slug.current == $category
  ][0] {
    _id,
    title,
    "slug": slug.current,
    date,
    // Until now we asked for 'images' wholesale, which returns only the raw
    // reference: {_type:'image', asset:{_ref:'image-<hash>-2400x1600-jpg'}}.
    // 'images[]{...}' projects INSIDE each array item, and 'asset->' follows the
    // reference to the sanity.imageAsset document, where the upload-time
    // metadata lives. That is where the real width/height come from.
    // (GROQ supports // comments. Note: no backticks in here — this whole query
    // is a JS template literal, so a backtick would end the string early.)
    images[]{
      _key,
      alt,
      caption,
      crop,
      hotspot,
      asset->{
        _id,
        metadata {
          lqip,
          dimensions { width, height, aspectRatio }
        }
      }
    },
    category->{ title, "slug": slug.current }
  }
`;

/**
 * Used by getStaticPaths in [category]/[album].astro.
 * Returns exactly the shape Astro wants: an array of { params: {...} }.
 * `defined(...)` guards against half-finished documents that would otherwise
 * produce a route like /photos/undefined/undefined.
 */
export const ALBUM_PATHS_QUERY = groq`
  *[_type == "album" && defined(slug.current) && defined(category->slug.current)] {
    "params": {
      "category": category->slug.current,
      "album": slug.current
    }
  }
`;

/** Same idea, for [category]/index.astro. */
export const CATEGORY_PATHS_QUERY = groq`
  *[_type == "category" && defined(slug.current)] {
    "params": { "category": slug.current }
  }
`;
