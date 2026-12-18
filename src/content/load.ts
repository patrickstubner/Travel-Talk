import { rawCatalog } from '../../content/index'
import { TARGET_LANGS } from '../domain/languages'
import { catalogSchema, formatCatalogIssues, type Catalog } from '../domain/schema'

export type LoadResult = { ok: true; catalog: Catalog } | { ok: false; detail: string }

export function tryLoadCatalog(): LoadResult {
  const parsed = catalogSchema.safeParse(rawCatalog)
  if (!parsed.success) return { ok: false, detail: formatCatalogIssues(parsed.error.issues) }
  const missing: string[] = []
  for (const concept of parsed.data.concepts) {
    const langs = new Set(concept.realizations.map((row) => row.lang))
    for (const lang of TARGET_LANGS) {
      if (!langs.has(lang)) missing.push(`concept "${concept.id}" has no line for ${lang}`)
    }
  }
  if (missing.length > 0) return { ok: false, detail: missing.join('\n') }
  return { ok: true, catalog: parsed.data }
}

export function requireCatalog(): Catalog {
  const loaded = tryLoadCatalog()
  if (!loaded.ok) throw new Error(`CATALOG_INVALID\n${loaded.detail}`)
  return loaded.catalog
}
