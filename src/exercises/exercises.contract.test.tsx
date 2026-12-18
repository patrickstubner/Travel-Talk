// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from '@rstest/core'
import { z } from 'zod'
import { requireCatalog } from '../content/load'
import { createQueries } from '../content/queries'
import { APP_LANGS } from '../domain/languages'
import { dictionaries } from '../i18n/dictionary'
import { DAILY_NEW_CAP } from '../srs/session'
import { defaultSettings } from '../storage/types'
import { planDay } from './plan-day'
import { EXERCISES } from './registry'
import type { ExerciseContext, ExerciseItem, ExerciseModule } from './types'

const now = new Date('2026-06-01T12:00:00.000Z')
const settings = { ...defaultSettings, appLang: 'de' as const, targetLang: 'vi' as const, onboarded: true }
const catalog = createQueries(requireCatalog())

const dummySchema = z.strictObject({ id: z.string().min(1) })

const dummy: ExerciseModule<{ id: string }> = {
  type: 'dummy',
  version: 1,
  label: (copy) => copy.learnToday,
  icon: 'dummy',
  dataSchema: dummySchema,
  example: { id: 'dummy.one' },
  available: () => true,
  plan: (input) => (input.budget <= 0 ? [] : [{ exerciseType: 'dummy', id: 'dummy.one', isNew: true }].slice(0, input.budget)),
  View: ({ item }) => <p data-testid="dummy-exercise">{item.id}</p>,
  actions: () => [{ id: 'next', label: 'Next', onClick: () => undefined }],
}

function mockCtx(_item: ExerciseItem): ExerciseContext {
  return {
    catalog,
    app: 'de',
    target: 'vi',
    region: 'south',
    settings,
    prefs: {
      appLang: 'de',
      target: 'vi',
      region: 'south',
      voice: null,
      speed: 'auto',
      wordSpeed: 1,
      highlightWords: true,
      setSpeed: () => undefined,
      tags: () => [],
    },
    playback: {
      status: 'idle',
      playing: false,
      play: async () => undefined,
      stop: () => undefined,
      forget: () => undefined,
      halt: () => undefined,
      yield: () => undefined,
      speed: 1,
      words: [],
      times: null,
      activeWord: null,
      duration: null,
      offline: false,
      seconds: null,
      file: '',
    },
    take: {
      state: 'idle',
      start: async () => undefined,
      stop: () => undefined,
      take: null,
      reset: () => undefined,
      playBack: async () => undefined,
    },
    score: null,
    copy: dictionaries.de,
    cards: [],
    direction: 'de-vi',
    index: 0,
    total: 1,
    wordBlockIds: [],
    chrome: null,
    setClip: () => undefined,
    saveSettings: async () => undefined,
    commit: async () => undefined,
    skipWordBlock: () => undefined,
  }
}

describe('exercise contract', () => {
  it('gives every registered module a unique type, a label, a schema, a pure plan and at most three actions', () => {
    const types = EXERCISES.map((module) => module.type)
    expect(new Set(types).size).toBe(types.length)
    for (const module of EXERCISES) {
      expect(module.version).toBe(1)
      expect(module.icon.length).toBeGreaterThan(0)
      expect(module.dataSchema.parse(module.example)).toEqual(module.example)
      for (const lang of APP_LANGS) {
        expect(module.label(dictionaries[lang]).trim().length).toBeGreaterThan(0)
      }
      const input = {
        catalog,
        cards: [],
        direction: 'de-vi',
        now,
        budget: 3,
        kind: 'mix' as const,
        app: 'de' as const,
        target: 'vi' as const,
        region: 'south' as const,
        skipWords: false,
      }
      const once = module.plan(input)
      const twice = module.plan(input)
      expect(once).toEqual(twice)
      expect(once.length).toBeLessThanOrEqual(input.budget)
      expect(module.plan({ ...input, budget: 0 })).toEqual([])
      expect((module.actions?.(null) ?? []).length).toBeLessThanOrEqual(3)
      expect((module.actions?.({ copy: dictionaries.de }) ?? []).length).toBeLessThanOrEqual(3)
    }
  })

  it('runs a new module from the list passed to planDay, without a change to PracticePage', () => {
    const onlyDummy = planDay({
      modules: [dummy],
      catalog,
      cards: [],
      direction: 'de-vi',
      now,
      settings,
      kind: 'mix',
    })
    expect(onlyDummy).toEqual([{ exerciseType: 'dummy', id: 'dummy.one', isNew: true }])
    const withDay = planDay({
      modules: [...EXERCISES, dummy],
      catalog,
      cards: [],
      direction: 'de-vi',
      now,
      settings,
      kind: 'mix',
    })
    const phrases = planDay({
      modules: EXERCISES,
      catalog,
      cards: [],
      direction: 'de-vi',
      now,
      settings,
      kind: 'mix',
    })
    expect(withDay.slice(0, phrases.length)).toEqual(phrases)
    expect(withDay.length).toBeLessThanOrEqual(DAILY_NEW_CAP)
    const added = withDay.find((item) => item.exerciseType === 'dummy')
    expect(added?.id).toBe('dummy.one')
    const host = [...EXERCISES, dummy].find((module) => module.type === added?.exerciseType)
    if (!host || !added) throw new Error('dummy module was not planned')
    expect(host).toBe(dummy)
    render(<host.View item={added} ctx={mockCtx(added)} onDone={() => undefined} />)
    expect(screen.getByTestId('dummy-exercise').textContent).toBe('dummy.one')
  })

  it('renders each registered view from a mock context', () => {
    for (const module of EXERCISES) {
      const item = { exerciseType: module.type, id: 'missing.from.contract', isNew: true }
      const view = render(<module.View item={item} ctx={mockCtx(item)} onDone={() => undefined} />)
      expect(view.container.textContent).not.toBeNull()
      view.unmount()
    }
  })
})
