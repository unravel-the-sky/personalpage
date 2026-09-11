import {ImagesIcon} from '@sanity/icons/Images'
import {defineArrayMember, defineField, defineType} from 'sanity'

/**
 * An album is a set of photographs. Normally it belongs to a category
 * (/concerts/kings-of-convenience). Leave `category` empty to make it a
 * standalone album that gets its own entry in the navigation (/freedom-is-a-landscape).
 */
export const album = defineType({
  name: 'album',
  title: 'Album',
  type: 'document',
  icon: ImagesIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'reference',
      to: [{type: 'category'}],
      description: 'Leave empty to show this album directly in the navigation instead.',
    }),
    defineField({
      name: 'order',
      type: 'number',
      description:
        'Position in the navigation. Only used when the album has no category — it is sorted together with the categories.',
      hidden: ({document}) => Boolean(document?.category),
    }),
    defineField({name: 'date', type: 'date'}),
    defineField({
      name: 'yearLabel',
      title: 'Year label',
      type: 'string',
      description:
        'Optional override for the displayed year, e.g. "2019 — 2024". Defaults to the year of the date.',
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 5,
      description:
        'Optional. A few sentences about the intention behind this album, shown above the pictures. Separate paragraphs with a blank line.',
    }),
    defineField({name: 'coverImage', type: 'image', options: {hotspot: true}}),
    defineField({
      name: 'images',
      title: 'Pictures',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({name: 'alt', title: 'Alt text', type: 'string'}),
            defineField({name: 'caption', title: 'Caption', type: 'string'}),
          ],
        }),
      ],
    }),
  ],
  orderings: [
    {title: 'Date, newest first', name: 'dateDesc', by: [{field: 'date', direction: 'desc'}]},
  ],
  preview: {
    select: {title: 'title', category: 'category.title', date: 'date', media: 'coverImage'},
    prepare({title, category, date}) {
      const year = date ? new Date(date).getFullYear() : undefined
      return {
        title,
        subtitle: [category ?? 'Standalone', year].filter(Boolean).join(' · '),
      }
    },
  },
})
