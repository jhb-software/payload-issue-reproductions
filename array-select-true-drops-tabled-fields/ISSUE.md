## Describe the Bug

On the Drizzle adapters (`@payloadcms/db-postgres`, `@payloadcms/db-sqlite`), selecting an `array` field as a whole returns its rows without the values stored in side tables: relationships and uploads that are polymorphic (`relationTo: [...]`) or `hasMany` (`_rels`), `hasMany` text (`_texts`) and `hasMany` number (`_numbers`). Every other field of the rows is there, so the missing values read as "not set". The same happens in exclude mode, when the array is left in by `select: { otherField: false }`. Naming the array's fields (`select: { links: { label: true, page: true } }`) or selecting nothing returns them. A `group` and a `blocks` field with the same fields, selected as `true`, are not affected.

```ts
// collection 'menus': { name: 'title', type: 'text' }, { name: 'links', type: 'array', fields: [
//   { name: 'label', type: 'text' },
//   { name: 'one', type: 'relationship', relationTo: 'pages' },
//   { name: 'page', type: 'relationship', relationTo: ['pages', 'categories'] },
//   { name: 'many', type: 'relationship', relationTo: 'pages', hasMany: true },
//   { name: 'polyMany', type: 'relationship', relationTo: ['pages', 'categories'], hasMany: true },
//   { name: 'tags', type: 'text', hasMany: true },
//   { name: 'weights', type: 'number', hasMany: true },
// ] }

await payload.findByID({ collection: 'menus', id, depth: 0 })
// links[0]: { id, label: 'Home', one: 1, page: { relationTo: 'pages', value: 1 }, many: [1], polyMany: [{ relationTo: 'categories', value: 1 }], tags: ['a', 'b'], weights: [1, 2] }

await payload.findByID({ collection: 'menus', id, depth: 0, select: { links: true } })
await payload.findByID({ collection: 'menus', id, depth: 0, select: { title: false } })
// links[0]: { id, label: 'Home', one: 1, many: [], polyMany: [], tags: [], weights: [] }
```

`page` is missing and the `hasMany` values are empty. `one` is fine because a monomorphic, non-`hasMany` relationship is a column on the array table.

**Cause:** in [`packages/drizzle/src/find/traverseFields.ts`](https://github.com/payloadcms/payload/blob/v3.94.2/packages/drizzle/src/find/traverseFields.ts#L112-L207), `case 'array'`, the recursion into the array's fields passes `select: undefined` when `arraySelect === true` ([L190](https://github.com/payloadcms/payload/blob/v3.94.2/packages/drizzle/src/find/traverseFields.ts#L190)), and passes neither `selectAllOnCurrentLevel` nor a `forceWithFields` that reflects it ([L185](https://github.com/payloadcms/payload/blob/v3.94.2/packages/drizzle/src/find/traverseFields.ts#L185)). In the `default` case, [`if (!select && !selectAllOnCurrentLevel) break`](https://github.com/payloadcms/payload/blob/v3.94.2/packages/drizzle/src/find/traverseFields.ts#L697) then exits before `withTabledFields.rels / texts / numbers` is set, so `_rels`, `_texts` and `_numbers` are never joined for the document. Exclude mode recurses the same way, with `arraySelect` undefined.

The sibling cases already handle it:

- `group` / `tab` ([L363-L366](https://github.com/payloadcms/payload/blob/v3.94.2/packages/drizzle/src/find/traverseFields.ts#L363-L366)): `selectAllOnCurrentLevel: selectAllOnCurrentLevel || fieldSelect === true || (selectMode === 'exclude' && typeof fieldSelect === 'undefined')`
- `blocks` ([L313](https://github.com/payloadcms/payload/blob/v3.94.2/packages/drizzle/src/find/traverseFields.ts#L313)): `forceWithFields: blockSelect === true`

The bug only shows when nothing else in the document turns those joins on. A `group` or `blocks` field with a `hasMany` value, selected in the same query, sets `withTabledFields.rels` for the whole document and masks it, which is why the reproduction keeps the group and blocks controls in a separate collection.

**Suggested fix:** in the `array` case, pass

```ts
forceWithFields:
  forceWithFields || arraySelect === true || (selectMode === 'exclude' && typeof arraySelect === 'undefined'),
```

as `blocks` does. Applying this to the installed `dist` makes all 6 tests in the reproduction pass.

The reproduction uses Postgres. The same 2 tests fail on `@payloadcms/db-sqlite` 3.94.2 (in-memory database), since both adapters share this code.

**v4 is also affected, with the same cause and fix.** The `array` case is unchanged on `main` and in `4.0.0-beta.12`. I ran this reproduction against `4.0.0-beta.12` (with `overrideAccess: true`, since v4 enforces access control in the Local API): the same 2 tests fail, and the fix above makes all 6 pass.

## Link to the code that reproduces this issue

https://github.com/jhb-software/payload-issue-reproductions/tree/main/array-select-true-drops-tabled-fields/

## Reproduction Steps

1. Clone this repo and open the `array-select-true-drops-tabled-fields/` directory
2. `pnpm install`
3. `docker compose up -d` (or set `DATABASE_URI` to any Postgres database)
4. `pnpm test:int`: 2 of 6 tests fail. The no-select, named-fields, group and blocks control tests pass.

```
✓ array selected as a whole > control: no select returns every value of the array row
✓ array selected as a whole > control: naming the array fields returns every value
× array selected as a whole > include select `{ links: true }` returns every value of the array row
× array selected as a whole > exclude select `{ title: false }` returns every value of the array row
✓ control: group and blocks selected as a whole > `{ featured: true }` returns every value of the group
✓ control: group and blocks selected as a whole > `{ sections: true }` returns every value of the block

- Expected
+ Received

  {
    "label": "Home",
-   "many": [
-     1,
-   ],
+   "many": [],
    "one": 1,
-   "page": {
-     "relationTo": "pages",
-     "value": 1,
-   },
-   "polyMany": [
-     {
-       "relationTo": "categories",
-       "value": 1,
-     },
-   ],
-   "tags": [
-     "a",
-     "b",
-   ],
-   "weights": [
-     1,
-     2,
-   ],
+   "polyMany": [],
+   "tags": [],
+   "weights": [],
  }
```

## Which area(s) are affected?

db: postgres

## Environment Info

```
Binaries:
  Node: 22.23.5
  npm: 10.9.9
  Yarn: 1.22.22
  pnpm: 10.28.0
Relevant Packages:
  payload: 3.94.2
  @payloadcms/db-postgres: 3.94.2
  @payloadcms/drizzle: 3.94.2
  @payloadcms/translations: 3.94.2
Operating System:
  Platform: linux
  Arch: x64
  Available memory (MB): 16088
  Available CPU cores: 4
```
