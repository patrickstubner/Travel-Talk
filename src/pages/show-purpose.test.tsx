// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { dictionaries } from '../i18n/dictionary'
import { audioPlayerMock } from '../test/audio-fake' with { rstest: 'importActual' }
import { renderWithApp } from '../test/render-with-app'

rs.mock('../audio/player', () => audioPlayerMock())

afterEach(() => {
  cleanup()
})

describe('show purpose', () => {
  it('explains the large phrase in every app language', () => {
    expect(dictionaries.de.showPurpose).toMatch(/Apotheke/)
    expect(dictionaries.en.showPurpose).toMatch(/pharmacy/)
    expect(dictionaries['pt-BR'].showPurpose).toMatch(/farmácia/)
    expect(dictionaries.vi.showPurpose).toMatch(/nhà thuốc/i)
    expect(dictionaries.vi.showPurpose).toBe(
      'Chế độ Đưa hiển thị một câu lớn trên màn hình để bạn đưa cho người khác xem, ví dụ khi cấp cứu hoặc ở nhà thuốc, và có thể phát âm thanh.',
    )
    expect(new Set(Object.values(dictionaries).map((copy) => copy.showPurpose)).size).toBe(5)
  })

  it('places the purpose under the line for the other person', async () => {
    const view = await renderWithApp(null, { route: '/show/emergency.pharmacy' })
    const section = await screen.findByTestId('show')
    expect(section.textContent).toContain('Für die andere Person')
    expect(section.textContent).not.toContain(dictionaries.de.showPurpose)
    view.user.click(screen.getByRole('button', { name: dictionaries.de.infoOpen }))
    expect(screen.getByRole('dialog').textContent).toContain(dictionaries.de.showPurpose)
  })
})
