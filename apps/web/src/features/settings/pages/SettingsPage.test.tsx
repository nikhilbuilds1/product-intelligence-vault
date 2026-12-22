import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { mockMatchMedia } from '@/test/match-media'
import { renderApp } from '@/test/render'

describe('SettingsPage', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    mockMatchMedia(false)
  })

  it('switches the theme with accessible radio buttons', async () => {
    const { user } = renderApp({ route: '/settings' })
    const group = await screen.findByRole('group', { name: 'Theme' })
    expect(group).toBeInTheDocument()

    const system = screen.getByRole('radio', { name: 'System' })
    expect(system).toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()
    expect(document.documentElement).toHaveClass('dark')
  })
})
