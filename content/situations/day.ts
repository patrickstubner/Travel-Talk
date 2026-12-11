import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'day',
    order: 7,
    depth: 'starter',
    title: {
      de: 'Alltag',
      en: 'Everyday life',
      'pt-BR': 'Dia a dia',
      vi: 'Sinh hoạt hằng ngày',
    },
    summary: {
      de: 'Gruss, Bitte, Zahlen, heute und morgen.',
      en: 'Greeting, please, numbers, today and tomorrow.',
      'pt-BR': 'Cumprimento, por favor, números, hoje e amanhã.',
      vi: 'Chào, làm ơn, số, hôm nay và ngày mai.',
    },

    canDo: {
      de: 'Du kannst grüssen und bitten.',
      en: 'You can greet someone and ask for something.',
      'pt-BR': 'Você pode cumprimentar e pedir.',
      vi: 'Bạn có thể chào và nhờ.',
    },
  }

export default situation
