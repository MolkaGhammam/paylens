import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { HelloPage } from './pages/HelloPage'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/hello" element={<HelloPage />} />
        <Route path="*" element={<Navigate to="/hello" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
