const read = { de: 'a', en: 'a', 'pt-BR': 'a', vi: 'a' }
const form = { ipa: '/a/', read }

export const words = [
  {
    id: 'w.example',
    hand: false,
    citation: { de: 'Beispiel', en: 'example', 'pt-BR': 'exemplo', vi: 'ví dụ' },
    sentences: ['example.hello'],
  },
]

export const wordSounds = [
  {
    id: 'w.example',
    de: form,
    en: form,
    'pt-BR': form,
    vi: form,
  },
]
