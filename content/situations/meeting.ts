import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'meeting',
    order: 9,
    depth: 'core',
    title: {
      de: 'Menschen treffen',
      en: 'Meeting people',
      'pt-BR': 'Conhecer pessoas',
      vi: 'Gặp gỡ',
    },
    summary: {
      de: 'Vorstellen, nachfragen, Smalltalk, Abschied, Kontakt. Anrede wählbar.',
      en: 'Introduce yourself, follow up, small talk, goodbye, contact. Address forms you can choose.',
      'pt-BR': 'Apresentar-se, perguntar, conversa fiada, despedida, contato. Tratamento à escolha.',
      vi: 'Giới thiệu, hỏi lại, chuyện phiếm, tạm biệt, số điện thoại. Chọn cách xưng hô.',
    },

    canDo: {
      de: 'Du kannst dich vorstellen.',
      en: 'You can introduce yourself.',
      'pt-BR': 'Você pode se apresentar.',
      vi: 'Bạn có thể giới thiệu bản thân.',
    },
  }

export default situation
