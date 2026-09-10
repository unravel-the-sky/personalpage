import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'
import {structure, SINGLETONS} from './structure'

export default defineConfig({
  name: 'default',
  title: 'Sadan Ekdemir Portfolio',

  projectId: 'p2wg41j3',
  dataset: 'production',

  plugins: [structureTool({structure}), visionTool()],

  schema: {
    types: schemaTypes,
    // Singletons are created from the structure pane, not the "new document" menu.
    templates: (templates) => templates.filter((t) => !SINGLETONS.includes(t.schemaType)),
  },

  document: {
    // Singletons can't be duplicated or deleted.
    actions: (actions, {schemaType}) =>
      SINGLETONS.includes(schemaType)
        ? actions.filter(({action}) => !['duplicate', 'delete', 'unpublish'].includes(action ?? ''))
        : actions,
  },
})
