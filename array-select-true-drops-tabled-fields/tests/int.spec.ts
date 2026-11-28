import type { SelectType } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

let menuID: number | string
let footerID: number | string
let link: Record<string, unknown>

const find = async (collection: 'menus' | 'footers', select?: SelectType) => {
  const id = collection === 'menus' ? menuID : footerID
  const doc = await payload.findByID({ collection, id, depth: 0, select })
  return doc as Record<string, any>
}

beforeAll(async () => {
  const page = await payload.create({ collection: 'pages', data: { title: 'Home' } })
  const category = await payload.create({ collection: 'categories', data: { title: 'News' } })

  link = {
    label: 'Home',
    one: page.id,
    page: { relationTo: 'pages', value: page.id },
    many: [page.id],
    polyMany: [{ relationTo: 'categories', value: category.id }],
    tags: ['a', 'b'],
    weights: [1, 2],
  }

  const menu = await payload.create({
    collection: 'menus',
    data: { title: 'Main', links: [link] } as any,
  })
  menuID = menu.id

  const footer = await payload.create({
    collection: 'footers',
    data: { title: 'Main', featured: link, sections: [{ blockType: 'link', ...link }] } as any,
  })
  footerID = footer.id
})

describe('array selected as a whole', () => {
  it('control: no select returns every value of the array row', async () => {
    const doc = await find('menus')
    expect(doc.links[0]).toMatchObject(link)
  })

  it('control: naming the array fields returns every value', async () => {
    const doc = await find('menus', {
      links: { label: true, one: true, page: true, many: true, polyMany: true, tags: true, weights: true },
    })
    expect(doc.links[0]).toMatchObject(link)
  })

  it('include select `{ links: true }` returns every value of the array row', async () => {
    // Expected: the same row as without select.
    // Actual: `page` is missing and `many`, `polyMany`, `tags`, `weights` are `[]`, because
    // `menus_rels`, `menus_texts` and `menus_numbers` are never joined.
    const doc = await find('menus', { links: true })
    expect(doc.links[0]).toMatchObject(link)
  })

  it('exclude select `{ title: false }` returns every value of the array row', async () => {
    // Same gap in exclude mode: the array is left in, but its side-table values are not loaded.
    const doc = await find('menus', { title: false })
    expect(doc.links[0]).toMatchObject(link)
  })
})

describe('control: group and blocks selected as a whole', () => {
  it('`{ featured: true }` returns every value of the group', async () => {
    const doc = await find('footers', { featured: true })
    expect(doc.featured).toMatchObject(link)
  })

  it('`{ sections: true }` returns every value of the block', async () => {
    const doc = await find('footers', { sections: true })
    expect(doc.sections[0]).toMatchObject(link)
  })
})
