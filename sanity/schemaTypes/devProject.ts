import {CodeIcon} from '@sanity/icons/Code'
import {defineField, defineType} from 'sanity'

/** One row on the Development page. */
export const devProject = defineType({
  name: 'devProject',
  title: 'Development project',
  type: 'document',
  icon: CodeIcon,
  fields: [
    defineField({name: 'name', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'description', type: 'text', rows: 3}),
    defineField({
      name: 'stack',
      type: 'string',
      description: 'Short label shown on the right, e.g. "Astro · Sanity".',
    }),
    defineField({name: 'url', type: 'url'}),
    defineField({
      name: 'order',
      type: 'number',
      description: 'Lower numbers come first.',
    }),
  ],
  orderings: [{title: 'Order', name: 'orderAsc', by: [{field: 'order', direction: 'asc'}]}],
  preview: {
    select: {title: 'name', subtitle: 'stack'},
  },
})
