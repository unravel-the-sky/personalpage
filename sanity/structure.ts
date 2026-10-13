import {CaseIcon} from '@sanity/icons/Case'
import {CogIcon} from '@sanity/icons/Cog'
import type {StructureResolver} from 'sanity/structure'

// Document types that exist exactly once. They are pinned to a fixed _id and
// hidden from the generic type lists below.
export const SINGLETONS = ['siteSettings', 'cv']

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.listItem()
        .title('Site settings')
        .id('siteSettings')
        .icon(CogIcon)
        .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
      S.listItem()
        .title('CV')
        .id('cv')
        .icon(CaseIcon)
        .child(S.document().schemaType('cv').documentId('cv')),
      S.divider(),
      S.documentTypeListItem('category').title('Categories'),
      S.documentTypeListItem('album').title('Albums'),
      S.documentTypeListItem('devProject').title('Development projects'),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (item) =>
          !SINGLETONS.includes(item.getId() as string) &&
          !['category', 'album', 'devProject'].includes(item.getId() as string),
      ),
    ])
