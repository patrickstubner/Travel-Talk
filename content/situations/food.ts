import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'food',
    order: 6,
    depth: 'sample',
    title: {
      de: 'Restaurant, Essen und Trinken',
      en: 'Restaurant, food and drink',
      'pt-BR': 'Restaurante, comida e bebida',
      vi: 'Quán ăn, đồ ăn và thức uống',
    },
    summary: {
      de: 'Bestellen, Allergie, Rechnung. Ein kleiner fester Satz, kein volles Menü.',
      en: 'Order, allergy, the bill. A small fixed set, not a full menu.',
      'pt-BR': 'Pedir, alergia, a conta. Um conjunto pequeno, não um cardápio inteiro.',
      vi: 'Gọi món, dị ứng, tính tiền. Một nhóm nhỏ, chưa phải cả thực đơn.',
    },

    canDo: {
      de: 'Du kannst etwas bestellen.',
      en: 'You can order something.',
      'pt-BR': 'Você pode pedir alguma coisa.',
      vi: 'Bạn có thể gọi món.',
    },
  }

export default situation
