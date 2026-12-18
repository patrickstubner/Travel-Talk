/**
 * Checked words. A gloss group stays out until it is on this list.
 * The id is stable English, `w.water`. One form in two sentences is one card.
 */
export const words = [
  {
      id: 'w.i',
      hand: true,
      citation: { de: 'ich', en: 'I', 'pt-BR': 'eu', vi: 'tôi' },
      sentences: [
        'emergency.doctor',
        'emergency.breathe',
        'emergency.allergic',
        'emergency.peanut',
        'emergency.lost',
        'emergency.passport',
        'emergency.fever',
        'emergency.understand',
        'meet.origin',
        'meet.why',
        'arrival.tourist',
        'food.veg',
        'visa.need',
        'stay.reservation',
        'shop.look',
      ],
    },
  {
      id: 'w.yes',
      hand: true,
      citation: { de: 'ja', en: 'yes', 'pt-BR': 'sim', vi: 'dạ' },
      north: 'vâng',
      sentences: ['meet.yes'],
    },
  {
      id: 'w.please',
      hand: true,
      citation: { de: 'bitte', en: 'please', 'pt-BR': 'por favor', vi: 'làm ơn' },
      sentences: ['emergency.ambulance', 'day.please'],
    },
  {
      id: 'w.thanks',
      hand: true,
      citation: { de: 'danke', en: 'thank you', 'pt-BR': 'obrigado', vi: 'cảm ơn' },
      sentences: ['meet.thanks'],
    },
  {
      id: 'w.not',
      hand: true,
      citation: { de: 'nicht', en: 'not', 'pt-BR': 'não', vi: 'không' },
      sentences: ['emergency.breathe', 'emergency.understand', 'food.spicy', 'stay.wifi'],
    },
  {
      id: 'w.where',
      hand: true,
      citation: { de: 'wo', en: 'where', 'pt-BR': 'onde', vi: 'đâu' },
      sentences: ['emergency.pharmacy', 'emergency.hospital', 'arrival.taxi', 'arrival.exit', 'day.toilet', 'visa.where', 'sight.where'],
    },
  {
      id: 'w.here',
      hand: true,
      citation: { de: 'hier', en: 'here', 'pt-BR': 'aqui', vi: 'đây' },
      sentences: ['emergency.hurt', 'meet.food', 'food.order', 'stay.address'],
    },
  {
      id: 'w.water',
      hand: true,
      citation: { de: 'Wasser', en: 'water', 'pt-BR': 'água', vi: 'nước' },
      sentences: ['emergency.water', 'food.water'],
    },
  {
      id: 'w.help',
      hand: true,
      citation: { de: 'Hilfe!', en: 'help', 'pt-BR': 'socorro', vi: 'cứu với' },
      sentences: ['emergency.help'],
    },
]
