import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'

export async function openLogin(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: /^log in/i }))
}
