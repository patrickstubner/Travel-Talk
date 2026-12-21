import type { LanguageDef } from './type'

export const ptBR = {
  code: 'pt-BR',
  short: 'pt',
  roles: { app: true, target: true },
  endonym: 'Português (Brasil)',
  label: {
    de: 'Portugiesisch (Brasilien)',
    en: 'Portuguese (Brazil)',
    'pt-BR': 'português (Brasil)',
    vi: 'tiếng Bồ Đào Nha (Brasil)',
    'ar-XB': 'Português (Brasil)',
  },
  dir: 'ltr',
  script: 'latin',
  melody: { green: 2.5, yellow: 5 },
  spectralDistanceMax: 0.5,
  rhythmStarWeight: 0.5,
  portugueseSpeech: true,
  melodyReferences: true,
  fallback: ['en'],
  status: 'live',
  options: [
    {
      id: 'address',
      label: {
        de: 'Anrede',
        en: 'Form of address',
        'pt-BR': 'Tratamento',
        vi: 'Cách xưng hô',
      },
      choices: [
        {
          id: 'voce',
          label: 'você',
          default: true,
          note: {
            de: 'In vielen Alltagssituationen in Brasilien üblich, auch gegenüber unbekannten Personen im ähnlichen Alter. Regional verschieden.',
            en: 'Common in many everyday situations in Brazil, including with strangers of a similar age. It varies by region.',
            'pt-BR': 'Em muitas situações do dia a dia no Brasil, também com desconhecidos de idade parecida. Varia por região.',
            vi: 'Ở Brasil nhiều lúc dùng hàng ngày, cả với người lạ cùng lứa. Từng vùng một khác.',
          },
        },
        {
          id: 'senhor',
          label: 'o senhor',
          note: {
            de: 'Häufiger gegenüber älteren Männern oder in formelleren Lagen. Keine feste Altersgrenze.',
            en: 'More frequent with older men or in more formal settings. There is no fixed age line.',
            'pt-BR': 'Mais frequente com homens mais velhos ou em situações formais. Não há uma idade fixa.',
            vi: 'Hay dùng với người nam lớn tuổi hoặc lúc trang trọng hơn. Không có mốc tuổi cố định.',
          },
        },
        {
          id: 'senhora',
          label: 'a senhora',
          note: {
            de: 'Häufiger gegenüber älteren Frauen oder in formelleren Lagen. Keine feste Altersgrenze.',
            en: 'More frequent with older women or in more formal settings. There is no fixed age line.',
            'pt-BR': 'Mais frequente com mulheres mais velhas ou em situações formais. Não há uma idade fixa.',
            vi: 'Hay dùng với người nữ lớn tuổi hoặc lúc trang trọng hơn. Không có mốc tuổi cố định.',
          },
        },
      ],
    },
    {
      id: 'speaker',
      label: {
        de: 'Sprecherform',
        en: 'Speaker form',
        'pt-BR': 'Forma de quem fala',
        vi: 'Cách người nói',
      },
      choices: [
        {
          id: 'obrigado',
          label: 'obrigado',
          default: true,
          note: {
            de: 'Obrigado sagt häufig eine männliche sprechende Person, unabhängig vom Gegenüber.',
            en: 'Obrigado is what a male speaker often says, regardless of the listener.',
            'pt-BR': 'Obrigado é o que um homem costuma dizer, independente de quem ouve.',
            vi: 'Obrigado thường là lời của người nói là nam, không phụ thuộc người nghe.',
          },
        },
        {
          id: 'obrigada',
          label: 'obrigada',
          note: {
            de: 'Obrigada sagt häufig eine weibliche sprechende Person, unabhängig vom Gegenüber.',
            en: 'Obrigada is what a female speaker often says, regardless of the listener.',
            'pt-BR': 'Obrigada é o que uma mulher costuma dizer, independente de quem ouve.',
            vi: 'Obrigada thường là lời của người nói là nữ, không phụ thuộc người nghe.',
          },
        },
      ],
    },
  ],
} as const satisfies LanguageDef
