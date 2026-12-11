import type { Situation } from '../../../../content/phrase'

const situation: Situation = {
  id: 'example',
  order: 1,
  depth: 'starter',
  title: { de: 'Beispiel', en: 'Example', 'pt-BR': 'Exemplo', vi: 'Ví dụ' },
  summary: { de: 'Nur für den Index-Test.', en: 'Only for the index test.', 'pt-BR': 'Só para o teste do índice.', vi: 'Chỉ để kiểm tra chỉ mục.' },
  canDo: {
    de: 'Du kannst ein Beispiel sagen.',
    en: 'You can say an example.',
    'pt-BR': 'Você pode dizer um exemplo.',
    vi: 'Bạn có thể nói một ví dụ.',
  },
}

export default situation
