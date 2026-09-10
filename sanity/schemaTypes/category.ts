import {TagIcon} from '@sanity/icons/Tag'
import {defineField, defineType} from 'sanity'

/**
 * A category is a top-level section in the navigation ("Concerts", "Places", …)
 * that groups albums. Its `order` decides where it sits in the sidebar.
 */
export const category = defineType({
  name: 'category',
  title: 'Category',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'kicker',
      type: 'string',
      description: 'Small accent label shown above the title, e.g. "Live photography".',
    }),
    defineField({
      name: 'order',
      type: 'number',
      description: 'Position in the navigation. Lower numbers come first.',
    }),
    defineField({
      name: 'description',
      type: 'text',
    }),
    defineField({
      name: 'coverImage',
      type: 'image',
      description: 'Used when this category is featured on the home page.',
      options: {hotspot: true},
    }),
  ],
  orderings: [
    {
      title: 'Navigation order',
      name: 'orderAsc',
      by: [{field: 'order', direction: 'asc'}],
    },
  ],
  preview: {
    select: {title: 'title', subtitle: 'kicker', media: 'coverImage'},
  },
})
