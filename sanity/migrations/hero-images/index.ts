import {at, defineMigration, setIfMissing, unset} from 'sanity/migrate'

/**
 * The front-page hero used to be a single `heroImage` with a separate
 * `heroCaption`. It is now `heroImages[]`, where each entry carries its own
 * caption. Move the old value into the array and drop the old fields.
 *
 *   npx sanity migration run hero-images              # dry run
 *   npx sanity migration run hero-images --no-dry-run # apply
 */
export default defineMigration({
  title: 'Move heroImage + heroCaption into heroImages[]',
  documentTypes: ['siteSettings'],
  migrate: {
    document(doc) {
      const {heroImage, heroCaption} = doc as {
        heroImage?: Record<string, unknown>
        heroCaption?: string
      }
      const patches = []

      if (heroImage) {
        patches.push(
          at(
            'heroImages',
            setIfMissing([
              {
                ...heroImage,
                _key: Math.random().toString(36).slice(2, 10),
                ...(heroCaption ? {caption: heroCaption} : {}),
              },
            ]),
          ),
        )
      }
      if (heroImage) patches.push(at('heroImage', unset()))
      if (heroCaption) patches.push(at('heroCaption', unset()))

      return patches
    },
  },
})
