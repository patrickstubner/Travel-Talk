import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'emergency',
    order: 8,
    depth: 'core',
    title: {
      de: 'Notfall',
      en: 'Emergency',
      'pt-BR': 'Emergência',
      vi: 'Khẩn cấp',
    },
    summary: {
      de: 'Hilfe, Arzt, Allergie, Ausweis weg. Grosser Zeigen-Modus, offline.',
      en: 'Help, a doctor, an allergy, a missing passport. Large show mode, offline.',
      'pt-BR': 'Ajuda, médico, alergia, passaporte perdido. Modo mostrar, offline.',
      vi: 'Cứu, bác sĩ, dị ứng, mất hộ chiếu. Chế độ đưa màn hình, dùng offline.',
    },

    canDo: {
      de: 'Du kannst um Hilfe bitten.',
      en: 'You can ask for help.',
      'pt-BR': 'Você pode pedir ajuda.',
      vi: 'Bạn có thể gọi giúp.',
    },
  }

export default situation
