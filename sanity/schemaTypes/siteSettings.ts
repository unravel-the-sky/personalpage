import {CogIcon} from '@sanity/icons/Cog'
import {defineArrayMember, defineField, defineType} from 'sanity'

/**
 * Singleton (pinned in the Studio structure) holding everything that is not an
 * album: identity, home page copy, the About and Development pages, contact links.
 */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  icon: CogIcon,
  groups: [
    {name: 'identity', title: 'Identity', default: true},
    {name: 'home', title: 'Home'},
    {name: 'about', title: 'About'},
    {name: 'development', title: 'Development'},
    {name: 'contact', title: 'Contact'},
  ],
  fields: [
    // Identity
    defineField({
      name: 'title',
      title: 'Name',
      type: 'string',
      description: 'Wordmark in the sidebar and the <title> suffix.',
      group: 'identity',
    }),
    defineField({
      name: 'tagline',
      type: 'string',
      description: 'e.g. "Photographer & Developer".',
      group: 'identity',
    }),
    defineField({
      name: 'location',
      type: 'string',
      description: 'e.g. "Oslo, Norway". Shown on the About page and in the footer.',
      group: 'identity',
    }),

    // Home
    defineField({
      name: 'heroImages',
      title: 'Hero images',
      type: 'array',
      description:
        'One of these is shown at random on every visit to the front page. All are cropped to 16:9 around their hotspot.',
      group: 'home',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({name: 'alt', title: 'Alt text', type: 'string'}),
            defineField({
              name: 'caption',
              type: 'string',
              description: 'Small label under the image, e.g. "Storm light — from the archive".',
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'statement',
      type: 'text',
      rows: 3,
      description: 'The one-line statement under the hero. Also used as the meta description.',
      group: 'home',
    }),
    defineField({
      name: 'featured',
      title: 'Selected albums',
      type: 'array',
      description: 'Categories or albums shown as covers on the home page, in this order.',
      group: 'home',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{type: 'category'}, {type: 'album'}],
        }),
      ],
      validation: (rule) => rule.unique(),
    }),

    // About
    defineField({
      name: 'aboutHeading',
      type: 'string',
      description: 'e.g. "Behind the camera".',
      group: 'about',
    }),
    defineField({
      name: 'aboutBody',
      type: 'array',
      of: [defineArrayMember({type: 'block'})],
      group: 'about',
    }),
    defineField({
      name: 'portrait',
      type: 'image',
      options: {hotspot: true},
      group: 'about',
      fields: [defineField({name: 'alt', title: 'Alt text', type: 'string'})],
    }),

    // Development
    defineField({
      name: 'devHeading',
      type: 'string',
      description: 'e.g. "Web & app development".',
      group: 'development',
    }),
    defineField({
      name: 'devIntro',
      type: 'text',
      rows: 3,
      group: 'development',
    }),
    defineField({
      name: 'showDevelopment',
      title: 'Show development page in the sidemenu',
      type: 'boolean',
      initialValue: true,
      group: 'development'
    }),

    // Contact
    defineField({name: 'email', type: 'string', group: 'contact'}),
    defineField({name: 'phone', type: 'string', group: 'contact'}),
    defineField({name: 'github', type: 'url', group: 'contact'}),
    defineField({name: 'instagram', type: 'url', group: 'contact'}),
    defineField({name: 'linkedin', type: 'url', group: 'contact'}),
  ],
  preview: {
    prepare: () => ({title: 'Site settings'}),
  },
})
