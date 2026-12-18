import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from '@rstest/core'
import { extraPhrases } from '../../tools/fixtures/content-index/phrases/extra'
import { words as extraWords } from '../../tools/fixtures/content-index/words/extra'
import { renderContentIndex } from '../../tools/gen-content-index'

const repoRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))))

describe('content index', () => {
  it('picks up a new phrase file and a new word file without a code edit', () => {
    const source = renderContentIndex(join(repoRoot, 'tools/fixtures/content-index'))
    const generator = readFileSync(join(repoRoot, 'tools/gen-content-index.ts'), 'utf8')
    const handIndex = readFileSync(join(repoRoot, 'content/index.ts'), 'utf8')
    expect(source).toContain("from './phrases/extra'")
    expect(source).toContain("from './words/extra'")
    expect(source).toContain('...words_extra')
    expect(source).toContain('...wordSounds_extra')
    expect(generator).not.toContain('extra.ts')
    expect(generator).not.toContain('example.hello')
    expect(handIndex).not.toContain('extra')
    expect(extraPhrases.map((row) => row.id)).toEqual(['example.hello'])
    expect(extraWords.map((row) => row.id)).toEqual(['w.example'])
  })

  it('matches the index committed for the app content', () => {
    const root = join(repoRoot, 'content')
    expect(readFileSync(join(root, 'index.generated.ts'), 'utf8')).toBe(renderContentIndex(root))
  })
})
