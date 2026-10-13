import {CaseIcon} from '@sanity/icons/Case'
import {defineArrayMember, defineField, defineType} from 'sanity'

const MONTH = new Intl.DateTimeFormat('en-GB', {month: 'short', year: 'numeric', timeZone: 'UTC'})

/** "Mar 2023 — present" for previews. */
function dateRange(start?: string, end?: string) {
  if (!start) return undefined
  const fmt = (d: string) => MONTH.format(new Date(d))
  return `${fmt(start)} — ${end ? fmt(end) : 'present'}`
}

/**
 * Singleton (pinned in the Studio structure) holding the CV shown on the
 * Development page: experience, skills, education, languages, the PDF.
 * The page heading and intro stay in Site settings → Development.
 */
export const cv = defineType({
  name: 'cv',
  title: 'CV',
  type: 'document',
  icon: CaseIcon,
  groups: [
    {name: 'general', title: 'General', default: true},
    {name: 'experience', title: 'Experience'},
    {name: 'skills', title: 'Skills'},
    {name: 'education', title: 'Education & languages'},
  ],
  fields: [
    // General
    defineField({
      name: 'location',
      type: 'string',
      description: 'Shown in the link row under the intro, e.g. "Lisbon · Remote, Scandinavia".',
      group: 'general',
    }),
    defineField({
      name: 'pdf',
      title: 'CV (PDF)',
      type: 'file',
      options: {accept: 'application/pdf'},
      description: 'Linked as "Download CV" on the Development page.',
      group: 'general',
    }),

    // Experience
    defineField({
      name: 'experience',
      type: 'array',
      description: 'Sorted by start date on the site, newest first.',
      group: 'experience',
      of: [
        defineArrayMember({
          name: 'job',
          type: 'object',
          fields: [
            defineField({name: 'role', type: 'string', validation: (rule) => rule.required()}),
            defineField({
              name: 'organisation',
              type: 'string',
              description: 'e.g. "Computas AS · Oslo".',
            }),
            defineField({
              name: 'startDate',
              type: 'date',
              description: 'Only the month and year are shown.',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'endDate',
              type: 'date',
              description: 'Leave empty for "present".',
            }),
            defineField({
              name: 'note',
              type: 'text',
              rows: 2,
              description: 'Optional one-liner above the highlights.',
            }),
            defineField({
              name: 'highlights',
              type: 'array',
              of: [defineArrayMember({type: 'string'})],
            }),
          ],
          preview: {
            select: {title: 'role', org: 'organisation', start: 'startDate', end: 'endDate'},
            prepare: ({title, org, start, end}) => ({
              title,
              subtitle: [org, dateRange(start, end)].filter(Boolean).join(' · '),
            }),
          },
        }),
      ],
    }),
    defineField({
      name: 'earlier',
      title: 'Earlier experience',
      type: 'object',
      description: 'Optional closing row under the experience list.',
      group: 'experience',
      options: {collapsible: true},
      fields: [
        defineField({name: 'dates', type: 'string', description: 'e.g. "2007 — 2012".'}),
        defineField({name: 'text', type: 'text', rows: 2}),
      ],
    }),

    // Skills
    defineField({
      name: 'skills',
      type: 'array',
      group: 'skills',
      of: [
        defineArrayMember({
          name: 'skillGroup',
          type: 'object',
          fields: [
            defineField({
              name: 'area',
              type: 'string',
              description: 'e.g. "Frontend".',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'items',
              type: 'string',
              description: 'Comma-separated, e.g. "TypeScript, React, Vue".',
            }),
          ],
          preview: {select: {title: 'area', subtitle: 'items'}},
        }),
      ],
    }),

    // Education & languages
    defineField({
      name: 'education',
      type: 'array',
      group: 'education',
      of: [
        defineArrayMember({
          name: 'degree',
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              type: 'string',
              description: 'e.g. "MSc, Computational Science — Uppsala University".',
              validation: (rule) => rule.required(),
            }),
            defineField({name: 'dates', type: 'string', description: 'e.g. "2009 — 2011".'}),
            defineField({name: 'description', type: 'text', rows: 2}),
          ],
          preview: {select: {title: 'title', subtitle: 'dates'}},
        }),
      ],
    }),
    defineField({
      name: 'certifications',
      type: 'array',
      group: 'education',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'languages',
      type: 'array',
      group: 'education',
      of: [
        defineArrayMember({
          name: 'language',
          type: 'object',
          fields: [
            defineField({name: 'name', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'level', type: 'string', description: 'e.g. "Native".'}),
          ],
          preview: {select: {title: 'name', subtitle: 'level'}},
        }),
      ],
    }),
  ],
  preview: {
    prepare: () => ({title: 'CV'}),
  },
})
