import { Route, Routes } from 'react-router-dom'
import { HelloPage } from './pages/HelloPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SignInPage } from './pages/SignInPage'
import { WelcomePage } from './pages/WelcomePage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/hello" element={<HelloPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
