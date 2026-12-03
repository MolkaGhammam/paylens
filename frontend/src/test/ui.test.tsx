import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Avatar, Badge, Button, Card, EmptyState, Input, Logo, Skeleton, StatTile } from '../components/ui'

describe('reusable design primitives', () => {
  it('renders labeled controls and keeps button behavior', async () => {
    const onClick = vi.fn()
    render(<Card><Input label="Search" id="search" /><Button onClick={onClick}>Continue</Button></Card>)
    expect(screen.getByLabelText('Search')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('shows initials, status, skeleton and an honest empty state', () => {
    render(<><Logo /><Avatar name="Fictional User" /><Badge>Ready</Badge><StatTile label="Gross" value="3000.00" /><Skeleton label="Loading payroll" /><EmptyState title="No payslips" description="Your payslips will appear here." /></>)
    expect(screen.getByText('FU')).toBeTruthy()
    expect(screen.getByText('Ready')).toBeTruthy()
    expect(screen.getByText('3000.00')).toBeTruthy()
    expect(screen.getByRole('status', { name: 'Loading payroll' })).toBeTruthy()
    expect(screen.getByText('No payslips')).toBeTruthy()
  })
})
