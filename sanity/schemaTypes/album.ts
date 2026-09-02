import { defineField, defineType } from "sanity";

export const album = defineType({
  name: 'album',
  title: 'Album',
  type: 'document',
  fields: [
      defineField({
      name: 'category',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: (r) => r.required(),
    }),
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'title' },
      validation: (r) => r.required(),
    }),

    defineField({ name: 'date', type: 'date' }),
    defineField({ name: 'coverImage', type: 'image', options: { hotspot: true} }),
    defineField({
      name: 'images',
      title: 'Pictures',
      type: 'array',
      of: [
        {
          type: 'image',
          options: { hotspot: true},
          fields: [
            defineField({
              name: 'alt', 
              title: 'Alt text',
              type: 'string'
            }),
            defineField({
              name: 'caption',
              title: 'Caption',
              type: 'string'
            })
          ]
        }
      ]
    })
  ]
})