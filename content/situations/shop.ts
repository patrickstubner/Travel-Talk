import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'shop',
    order: 4,
    depth: 'starter',
    title: {
      de: 'Einkaufen',
      en: 'Shopping',
      'pt-BR': 'Compras',
      vi: 'Mua sắm',
    },
    summary: {
      de: 'Preis, Karte, Quittung. Handeln bleibt eine spätere Erweiterung.',
      en: 'Price, card, receipt. Bargaining can grow later.',
      'pt-BR': 'Preço, cartão, recibo. Pechincha fica para depois.',
      vi: 'Giá, thẻ, hoá đơn. Mặc cả có thể thêm sau.',
    },

    canDo: {
      de: 'Du kannst nach dem Preis fragen.',
      en: 'You can ask the price.',
      'pt-BR': 'Você pode perguntar o preço.',
      vi: 'Bạn có thể hỏi giá.',
    },
  }

export default situation
