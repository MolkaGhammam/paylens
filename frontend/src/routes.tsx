import { Route, Routes } from 'react-router-dom'
import { AddEmployeePage } from './pages/AddEmployeePage'
import { EmployeeHomePage } from './pages/EmployeeHomePage'
import { HelloPage } from './pages/HelloPage'
import { HrEmployeePage } from './pages/HrEmployeePage'
import { HrEmployeesPage } from './pages/HrEmployeesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PayrollRunsPage } from './pages/PayrollRunsPage'
import { PayslipPage } from './pages/PayslipPage'
import { RunHistoryPage } from './pages/RunHistoryPage'
import { RunPage } from './pages/RunPage'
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
      <Route
        path="/hr/employees"
        element={
          <RequireRole role="HR">
            <HrEmployeesPage />
          </RequireRole>
        }
      />
      <Route
        path="/hr/employees/new"
        element={
          <RequireRole role="HR">
            <AddEmployeePage />
          </RequireRole>
        }
      />
      <Route
        path="/hr/employees/:id"
        element={
          <RequireRole role="HR">
            <HrEmployeePage />
          </RequireRole>
        }
      />
      <Route
        path="/payroll/runs"
        element={
          <RequireRole role="PAYROLL">
            <PayrollRunsPage />
          </RequireRole>
        }
      />
      <Route
        path="/payroll/runs/:period"
        element={
          <RequireRole role="PAYROLL">
            <RunPage />
          </RequireRole>
        }
      />
      <Route
        path="/payroll/runs/:period/history"
        element={
          <RequireRole role="PAYROLL">
            <RunHistoryPage />
          </RequireRole>
        }
      />
      <Route path="/hello" element={<HelloPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
