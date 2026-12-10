import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { PEOPLE } from '../fixtures/people'
import { SessionProvider } from '../session/SessionContext'
import { renderApp } from '../test/renderApp'
import { SignInPage } from './SignInPage'

function Arrived() {
  return <p>arrived at {useLocation().pathname}</p>
}

function renderSignIn() {
  return render(
    <MemoryRouter initialEntries={['/sign-in']}>
      <SessionProvider>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="*" element={<Arrived />} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}

/** Stands in for the API: only the right password for a demo person works. */
function stubApi() {
  const fetchStub = vi.fn(async (_path: string, init: RequestInit) => {
    const { username, password } = JSON.parse(String(init.body)) as { username: string; password: string }
    const person = PEOPLE.find((p) => p.username === username)
    if (!person || password !== 'password') return new Response('{"code":"INVALID_CREDENTIALS"}', { status: 401 })
    return Response.json({ token: 'jwt', user: person })
  })
  vi.stubGlobal('fetch', fetchStub)
  return fetchStub
}

afterEach(() => vi.unstubAllGlobals())

describe('Sign in screen', () => {
  it('shows the door, the form with labelled inputs and the language switch', () => {
    renderApp('/sign-in')
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('amira@medina-co.tn')
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument()
    expect(screen.getByText('Welcome to')).toBeInTheDocument()
  })

  it.each([
    ['Amira', '/me'],
    ['Karim (HR)', '/hr/employees'],
    ['Leila (payroll)', '/payroll/runs'],
    ['Sami (admin)', '/admin/users'],
  ])('signing in as %s goes to %s', async (name, home) => {
    stubApi()
    renderSignIn()
    await userEvent.click(screen.getByRole('button', { name }))
    expect(await screen.findByText(`arrived at ${home}`)).toBeInTheDocument()
  })

  it('the main button sends the typed email and password to the API', async () => {
    const fetchStub = stubApi()
    renderSignIn()
    const email = screen.getByLabelText('Email')
    await userEvent.clear(email)
    await userEvent.type(email, 'leila@medina-co.tn')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('arrived at /payroll/runs')).toBeInTheDocument()
    expect(fetchStub.mock.calls[0][0]).toBe('/api/auth/login')
    expect(sessionStorage.getItem('paylens.token')).toBe('jwt')
  })

  it('shows one short line when the password is wrong', async () => {
    stubApi()
    renderSignIn()
    const password = screen.getByLabelText('Password')
    await userEvent.clear(password)
    await userEvent.type(password, 'not-it')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.')
    expect(sessionStorage.getItem('paylens.token')).toBeNull()
  })

  it('says so when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')))
    renderSignIn()
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The server cannot be reached.')
  })
})
