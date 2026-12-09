import { useMemo } from 'react'
import { useCatalog } from '../app/providers'
import { wordIds } from '../content/settings-lists'
import {
  IMPORT_FUTURE,
  IMPORT_LIMIT,
  IMPORT_NEWER,
  emptySnapshot,
  importKeepsLocalNote,
  parseImport,
  previewImport,
  retainLocalNote,
  toExport,
  type ImportPreview,
} from '../storage/import'
import { cleanPersonName, cleanPersonalNote, usesLang, type ImportedPerson, type ProgressSnapshot, type Settings } from '../storage/types'

export {
  IMPORT_FUTURE,
  IMPORT_LIMIT,
  IMPORT_NEWER,
  cleanPersonName,
  cleanPersonalNote,
  emptySnapshot,
  importKeepsLocalNote,
  parseImport,
  previewImport,
  retainLocalNote,
  toExport,
  usesLang,
  type ImportPreview,
  type ImportedPerson,
  type ProgressSnapshot,
  type Settings,
}

/** Concept ids the strict import accepts, including word cards. Settings is the only caller. */
export function useImportConceptIds(): ReadonlySet<string> {
  const catalog = useCatalog()
  return useMemo(() => new Set([...(catalog?.concepts.map((concept) => concept.id) ?? []), ...wordIds()]), [catalog])
}
