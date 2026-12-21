import type { LanguageDef } from './type'

export const vi = {
  code: 'vi',
  short: 'vi',
  roles: { app: true, target: true },
  endonym: 'Tiếng Việt',
  label: {
    de: 'Vietnamesisch',
    en: 'Vietnamese',
    'pt-BR': 'vietnamita',
    vi: 'tiếng Việt',
    'ar-XB': 'Tiếng Việt',
  },
  dir: 'ltr',
  script: 'latin-diacritics',
  tonal: true,
  wordsInfoOnly: true,
  regions: [
    {
      id: 'south',
      default: true,
      label: {
        de: 'Süd, Standard',
        en: 'South, default',
        'pt-BR': 'Sul, padrão',
        vi: 'Nam, mặc định',
      },
    },
    {
      id: 'north',
      label: {
        de: 'Nord, Variante',
        en: 'North, variant',
        'pt-BR': 'Norte, variante',
        vi: 'Bắc, biến thể',
      },
    },
  ],
  melody: { green: 1.5, yellow: 3 },
  spectralDistanceMax: 0.44,
  rhythmStarWeight: 0.3,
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
          id: 'anh',
          label: 'anh',
          default: true,
          note: {
            de: 'Häufig ein Mann, der etwas älter ist als die sprechende Person, oder ungefähr gleich alt. Die Grenze ist unscharf.',
            en: 'Often a man a little older than the speaker, or about the same age. The line is fuzzy.',
            'pt-BR': 'Com frequência um homem um pouco mais velho, ou da mesma idade. O limite é frouxo.',
            vi: 'Thường dùng cho người nam lớn hơn một chút hoặc ngang tuổi. Ranh giới không cố định.',
          },
        },
        {
          id: 'chi',
          label: 'chị',
          note: {
            de: 'Häufig eine Frau, die etwas älter ist als die sprechende Person.',
            en: 'Often a woman a little older than the speaker.',
            'pt-BR': 'Com frequência uma mulher um pouco mais velha.',
            vi: 'Thường dùng cho người nữ lớn hơn một chút.',
          },
        },
        {
          id: 'em',
          label: 'em',
          note: {
            de: 'Häufig eine jüngere Person. Wer selbst jünger ist, nennt sich oft auch em.',
            en: 'Often a younger person. A younger speaker often calls themself em as well.',
            'pt-BR': 'Com frequência uma pessoa mais nova. Quem é mais novo muitas vezes também se chama de em.',
            vi: 'Thường dùng cho người ít tuổi hơn. Người nói trẻ hơn cũng hay tự xưng em.',
          },
        },
        {
          id: 'co',
          label: 'cô',
          note: {
            de: 'Häufig eine Frau ungefähr im Alter der Eltern, in der Schule auch eine Lehrerin. Je nach Ort verschieden.',
            en: 'Often a woman about the age of one’s parents, and at school a teacher. It varies by place.',
            'pt-BR': 'Com frequência uma mulher da idade dos pais; na escola, também uma professora. Varia conforme o lugar.',
            vi: 'Thường là phụ nữ cỡ tuổi bố mẹ, ở trường cũng là cô giáo. Mỗi nơi dùng khác nhau.',
          },
        },
        {
          id: 'chu',
          label: 'chú',
          note: {
            de: 'Häufig ein Mann, der deutlich älter ist, aber noch nicht zur Grosselterngeneration gehört.',
            en: 'Often a man clearly older, but not of a grandparent’s generation.',
            'pt-BR': 'Com frequência um homem bem mais velho, ainda não da geração dos avós.',
            vi: 'Thường là người nam lớn tuổi hơn rõ, nhưng chưa đến thế hệ ông bà.',
          },
        },
        {
          id: 'bac',
          label: 'bác',
          note: {
            de: 'Häufig eine Person im Alter der älteren Geschwister der Eltern. Gilt für Männer und Frauen.',
            en: 'Often someone about the age of a parent’s older sibling. Used for men and women.',
            'pt-BR': 'Com frequência alguém da idade dos irmãos mais velhos dos pais. Vale para homens e mulheres.',
            vi: 'Thường là người cỡ anh chị của bố mẹ. Dùng cho cả nam và nữ.',
          },
        },
        {
          id: 'ong',
          label: 'ông',
          note: {
            de: 'Häufig ein deutlich älterer Mann. In Behörden kann es auch formeller klingen.',
            en: 'Often a much older man. In offices it can also sound more formal.',
            'pt-BR': 'Com frequência um homem bem mais velho. Em repartições também pode soar mais formal.',
            vi: 'Thường là người nam lớn tuổi. Ở cơ quan cũng có thể nghe trang trọng hơn.',
          },
        },
        {
          id: 'ba',
          label: 'bà',
          note: {
            de: 'Häufig eine deutlich ältere Frau. Nicht verwechseln mit ba für Vater im Süden.',
            en: 'Often a much older woman. Not the same as ba for “father” in the south.',
            'pt-BR': 'Com frequência uma mulher bem mais velha. Não é o ba de “pai” no sul.',
            vi: 'Thường là người nữ lớn tuổi. Khác với ba là “bố” ở miền Nam.',
          },
        },
      ],
    },
    {
      id: 'contact',
      label: {
        de: 'Kontakt',
        en: 'Contact',
        'pt-BR': 'Contato',
        vi: 'Liên hệ',
      },
      choices: [
        { id: 'phone', label: 'số điện thoại', default: true },
        { id: 'zalo', label: 'Zalo' },
      ],
    },
    {
      id: 'region',
      label: {
        de: 'Region',
        en: 'Region',
        'pt-BR': 'Região',
        vi: 'Vùng',
      },
      choices: [
        { id: 'south', label: 'Nam', default: true },
        { id: 'north', label: 'Bắc' },
      ],
    },
  ],
} as const satisfies LanguageDef
