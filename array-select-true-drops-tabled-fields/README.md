# array-select-true-drops-tabled-fields

Reproduction for a Payload 3 bug in the Drizzle adapters (`@payloadcms/drizzle`, used by `@payloadcms/db-postgres` and `@payloadcms/db-sqlite`): selecting an `array` field as a whole (`select: { links: true }`), or leaving it in through an exclude select (`select: { title: false }`), returns the array's rows without the values stored in side tables: polymorphic or `hasMany` relationships (`_rels`), `hasMany` text (`_texts`) and `hasMany` number (`_numbers`). Naming the array's fields, or selecting nothing, returns them. A `group` and a `blocks` field with the same fields, selected as `true`, are not affected.

## Steps

```bash
pnpm install
docker compose up -d   # or point DATABASE_URI at any Postgres database
pnpm test:int
```

2 of 6 tests fail: the include select and the exclude select on the array. The no-select, named-fields, group and blocks control tests pass.
