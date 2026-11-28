import type { Field } from 'payload'

export const linkFields: Field[] = [
  { name: 'label', type: 'text' },
  // A column on the row's own table: always returned.
  { name: 'one', type: 'relationship', relationTo: 'pages' },
  // Stored in the `_rels` table: dropped when the array is selected as a whole.
  { name: 'page', type: 'relationship', relationTo: ['pages', 'categories'] },
  { name: 'many', type: 'relationship', relationTo: 'pages', hasMany: true },
  { name: 'polyMany', type: 'relationship', relationTo: ['pages', 'categories'], hasMany: true },
  // Stored in the `_texts` table: dropped.
  { name: 'tags', type: 'text', hasMany: true },
  // Stored in the `_numbers` table: dropped.
  { name: 'weights', type: 'number', hasMany: true },
]
