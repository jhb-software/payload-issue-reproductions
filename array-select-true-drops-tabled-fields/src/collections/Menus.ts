import type { CollectionConfig } from 'payload'
import { linkFields } from './linkFields.js'

// Only an array next to a plain text field. Any other field that loads `_rels` / `_texts` /
// `_numbers` for the document (e.g. a group selected as a whole) would mask the bug.
export const Menus: CollectionConfig = {
  slug: 'menus',
  fields: [
    { name: 'title', type: 'text' },
    { name: 'links', type: 'array', fields: linkFields },
  ],
}
