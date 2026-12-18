import { configure } from '@testing-library/react'
import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'

configure({ asyncUtilTimeout: 5000 })

// Node has no IndexedDB. Rstest keeps node_modules in the worker module cache, so
// Dexie may have read the global before fake-indexeddb/auto installed it.
// Point Dexie at a factory on the current global for every test file.
const indexedDB = new IDBFactory()
globalThis.indexedDB = indexedDB
globalThis.IDBKeyRange = IDBKeyRange
Dexie.dependencies.indexedDB = indexedDB
Dexie.dependencies.IDBKeyRange = IDBKeyRange
