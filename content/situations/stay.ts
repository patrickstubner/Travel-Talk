import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'stay',
    order: 3,
    depth: 'starter',
    title: {
      de: 'Unterkunft',
      en: 'Accommodation',
      'pt-BR': 'Hospedagem',
      vi: 'Chỗ ở',
    },
    summary: {
      de: 'Hotel, Privatunterkunft oder Airbnb: Ankommen, WLAN, Problem.',
      en: 'Hotel, private room or rental: arrival, wifi, a problem.',
      'pt-BR': 'Hotel, casa ou aluguel: chegada, wi-fi, um problema.',
      vi: 'Khách sạn, nhà riêng hoặc thuê: đến, wifi, sự cố.',
    },

    canDo: {
      de: 'Du kannst in der Unterkunft ankommen.',
      en: 'You can arrive at the place you are staying.',
      'pt-BR': 'Você pode chegar na hospedagem.',
      vi: 'Bạn có thể nhận phòng.',
    },
  }

export default situation
