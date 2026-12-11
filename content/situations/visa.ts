import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'visa',
    order: 1,
    depth: 'starter',
    title: {
      de: 'Visum vor der Reise',
      en: 'Visa before the trip',
      'pt-BR': 'Visto antes da viagem',
      vi: 'Visa trước chuyến đi',
    },
    summary: {
      de: 'Fragen am Schalter und eine Karte mit Quellen. Keine Rechtsauskunft.',
      en: 'Counter questions and a sourced card. Not legal advice.',
      'pt-BR': 'Perguntas no balcão e um cartão com fontes. Não é orientação jurídica.',
      vi: 'Câu hỏi ở quầy và một thẻ có nguồn. Không phải tư vấn pháp lý.',
    },

    canDo: {
      de: 'Du kannst am Schalter nach dem Visum fragen.',
      en: 'You can ask about the visa at the counter.',
      'pt-BR': 'Você pode perguntar do visto no balcão.',
      vi: 'Bạn có thể hỏi visa ở quầy.',
    },
  }

export default situation
