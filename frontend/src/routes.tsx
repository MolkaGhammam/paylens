import { Route, Routes } from 'react-router-dom'
import { EmployeeHomePage } from './pages/EmployeeHomePage'
import { HelloPage } from './pages/HelloPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PayslipPage } from './pages/PayslipPage'
import { SignInPage } from './pages/SignInPage'
import { RequireRole } from './session/SessionContext'
import { WelcomePage } from './pages/WelcomePage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/sign-in" element={<SignInPage />} />
      <Route
        path="/me"
        element={
          <RequireRole role="EMPLOYEE">
            <EmployeeHomePage />
          </RequireRole>
        }
      />
      <Route
        path="/me/payslips/:period"
        element={
          <RequireRole role="EMPLOYEE">
            <PayslipPage />
          </RequireRole>
        }
      />
      <Route path="/hello" element={<HelloPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
