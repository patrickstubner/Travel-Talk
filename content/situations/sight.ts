import type { Situation } from '../phrase'

const situation: Situation = {
    id: 'sight',
    order: 5,
    depth: 'starter',
    title: {
      de: 'Sehenswürdigkeiten',
      en: 'Sights and activities',
      'pt-BR': 'Passeios',
      vi: 'Tham quan',
    },
    summary: {
      de: 'Ticket, Öffnungszeit, Foto, Weg.',
      en: 'Ticket, opening time, photo, the way.',
      'pt-BR': 'Ingresso, horário, foto, caminho.',
      vi: 'Vé, giờ mở cửa, chụp ảnh, đường đi.',
    },

    canDo: {
      de: 'Du kannst nach einem Ticket fragen.',
      en: 'You can ask for a ticket.',
      'pt-BR': 'Você pode pedir um ingresso.',
      vi: 'Bạn có thể hỏi vé.',
    },
  }

export default situation
