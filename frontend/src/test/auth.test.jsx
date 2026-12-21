import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../api/client.js', async () => {
  const actual = await vi.importActual('../api/client.js')
  return {
    ...actual,
    authApi: { login: vi.fn(), register: vi.fn() },
    accountApi: { me: vi.fn() },
  }
})

import { accountApi, authApi } from '../api/client.js'
import { AuthProvider } from '../context/AuthContext.jsx'
import ProtectedRoute from '../components/ProtectedRoute.jsx'
import { Login } from '../pages/Auth.jsx'

const renderApp = (initial) => render(
  <MemoryRouter initialEntries={[initial]}>
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}><Route path="/app" element={<h1>Private dashboard</h1>} /></Route>
      </Routes>
    </AuthProvider>
  </MemoryRouter>,
)

beforeEach(() => { vi.clearAllMocks() })

describe('protected routes', () => {
  it('redirects anonymous visitors to the login page', async () => {
    renderApp('/app')
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument()
  })

  it('lets an authenticated user in after login', async () => {
    authApi.login.mockResolvedValue({ token: 't', user: { id: 1, email: 'a@b.c', fullName: 'A' } })
    renderApp('/login')
    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.c')
    await userEvent.type(screen.getByLabelText(/password/i), 'Passw0rd1')
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }))
    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith({ email: 'a@b.c', password: 'Passw0rd1' }))
    expect(localStorage.getItem('medimind_token')).toBe('t')
  })

  it('shows a safe error message when login fails', async () => {
    authApi.login.mockRejectedValue({ response: { data: { message: 'Invalid email or password.' } } })
    renderApp('/login')
    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.c')
    await userEvent.type(screen.getByLabelText(/password/i), 'wrongpass1')
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
  })

  it('restores a session from a stored token', async () => {
    localStorage.setItem('medimind_token', 'stored')
    accountApi.me.mockResolvedValue({ id: 1, email: 'a@b.c', fullName: 'A' })
    renderApp('/app')
    expect(await screen.findByText('Private dashboard')).toBeInTheDocument()
  })
})
