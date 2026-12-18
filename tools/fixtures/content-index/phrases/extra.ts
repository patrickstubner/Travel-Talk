import { phrase } from '../../../../content/phrase'

const context = {
  de: 'Ein Beispielsatz.',
  en: 'An example line.',
  'pt-BR': 'Uma frase de exemplo.',
  vi: 'Một câu ví dụ.',
}

export const extraPhrases = [
  phrase({
    id: 'example.hello',
    situationIds: ['example'],
    context,
    de: 'Hallo.',
    en: 'Hello.',
    pt: 'Olá.',
    vi: 'Xin chào.',
  }),
]
