import type { CollectionConfig } from 'payload'
import { linkFields } from './linkFields.js'

// Control: the same fields in a group and in a block. Selecting these as a whole returns every value.
export const Footers: CollectionConfig = {
  slug: 'footers',
  fields: [
    { name: 'title', type: 'text' },
    { name: 'featured', type: 'group', fields: linkFields },
    { name: 'sections', type: 'blocks', blocks: [{ slug: 'link', fields: linkFields }] },
  ],
}
