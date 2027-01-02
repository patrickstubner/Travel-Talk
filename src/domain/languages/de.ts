import type { LanguageDef } from './type'

export const de = {
  code: 'de',
  short: 'de',
  roles: { app: true, target: true },
  endonym: 'Deutsch',
  label: {
    de: 'Deutsch',
    en: 'German',
    'pt-BR': 'alemão',
    vi: 'tiếng Đức',
    'ar-XB': 'Deutsch',
  },
  dir: 'ltr',
  script: 'latin',
  htmlLang: 'de-CH',
  fairWordStars: true,
  // Wider than the first-version band (1.5/3): a different voice of the same
  // sentence was often red on melody although every word was recognised.
  melody: { green: 2, yellow: 4 },
  spectralDistanceMax: 0.5,
  rhythmStarWeight: 1,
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
          id: 'sie',
          label: 'Sie',
          default: true,
          note: {
            de: 'Gegenüber unbekannten Erwachsenen in Deutschland und der Deutschschweiz häufig die erste Wahl, bis jemand das Du anbietet.',
            en: 'Often the first choice with adult strangers in Germany and German-speaking Switzerland, until someone offers du.',
            'pt-BR': 'Muitas vezes a primeira escolha com adultos desconhecidos na Alemanha e na Suíça alemã, até alguém oferecer o du.',
            vi: 'Với người lớn chưa quen ở Đức và vùng tiếng Đức của Thụy Sĩ, thường bắt đầu bằng Sie cho đến khi được mời xưng du.',
          },
        },
        {
          id: 'du',
          label: 'du',
          note: {
            de: 'Unter jüngeren Leuten und nach einem Angebot häufig. Nicht von sich aus mit älteren Unbekannten beginnen.',
            en: 'Frequent among younger people and after an offer. Do not start with it toward older strangers on your own.',
            'pt-BR': 'Frequente entre gente mais nova e depois de um convite. Não comece sozinho com pessoas mais velhas que você não conhece.',
            vi: 'Hay gặp giữa người trẻ và sau khi được mời. Đừng tự mở đầu với người lạ lớn tuổi.',
          },
        },
      ],
    },
  ],
} as const satisfies LanguageDef
