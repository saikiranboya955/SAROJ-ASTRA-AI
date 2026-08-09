import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import WorkspacePage from './pages/WorkspacePage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/app" element={<WorkspacePage />} />
          {/* Future modular routes: /app/chat, /app/documents, /app/memory, /app/tools, etc. */}
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
