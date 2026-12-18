import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'arrival',
    order: 2,
    depth: 'sample',
    title: {
      de: 'Ankunft und Einreise',
      en: 'Arrival and immigration',
      'pt-BR': 'Chegada e imigração',
      vi: 'Đến nơi và nhập cảnh',
    },
    summary: {
      de: 'Kurze Sätze für Passkontrolle, Gepäck und den Weg nach draussen.',
      en: 'Short lines for passport control, luggage and the way out.',
      'pt-BR': 'Frases curtas para o controle, a bagagem e a saída.',
      vi: 'Câu ngắn cho kiểm tra hộ chiếu, hành lý và lối ra.',
    },

    canDo: {
      de: 'Du kannst sagen, warum du hier bist.',
      en: 'You can say why you are here.',
      'pt-BR': 'Você pode dizer por que está aqui.',
      vi: 'Bạn có thể nói vì sao bạn ở đây.',
    },
  }

export default situation
