import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Package } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'

describe('EmptyState', () => {
  it('renders a labelled region with title, description and action', () => {
    render(
      <EmptyState
        icon={Package}
        title="No products yet"
        description="Add your first product."
        action={<button type="button">Add product</button>}
      />,
    )
    expect(screen.getByRole('region', { name: 'No products yet' })).toBeInTheDocument()
    expect(screen.getByText('Add your first product.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add product' })).toBeInTheDocument()
  })

  it('gives each instance a unique label id', () => {
    render(
      <>
        <EmptyState icon={Package} title="First" description="a" />
        <EmptyState icon={Package} title="Second" description="b" />
      </>,
    )
    expect(screen.getByRole('region', { name: 'First' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Second' })).toBeInTheDocument()
  })
})

describe('ErrorState', () => {
  it('is announced as an alert and calls onRetry', async () => {
    const onRetry = vi.fn()
    const user = userEvent.setup()
    render(<ErrorState onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('omits the retry button when there is nothing to retry', () => {
    render(<ErrorState title="Not available" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
