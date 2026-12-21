import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatRange, SimulatedBanner, StatusBadge } from '../components/ui.jsx'

describe('StatusBadge', () => {
  it('labels abnormal and normal statuses', () => {
    render(<><StatusBadge status="HIGH" /><StatusBadge status="NORMAL" /></>)
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('In range')).toBeInTheDocument()
  })
})

describe('formatRange', () => {
  it('never invents a range', () => {
    expect(formatRange({ refLow: 12, refHigh: 15.5 })).toBe('12 - 15.5')
    expect(formatRange({ refHigh: 100 })).toBe('< 100')
    expect(formatRange({ refLow: 50 })).toBe('> 50')
    expect(formatRange({})).toBe('not given in report')
  })
})

describe('SimulatedBanner', () => {
  it('clearly says the response is simulated', () => {
    render(<SimulatedBanner reason="No API key" />)
    expect(screen.getByRole('note')).toHaveTextContent(/simulated response - not ai analysis/i)
    expect(screen.getByRole('note')).toHaveTextContent('No API key')
  })
})
