import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import DocsPage from './pages/DocsPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import WorkspacePage from './pages/WorkspacePage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/docs" element={<DocsPage />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            {/* Primary entry - chat workspace */}
            <Route path="/app" element={<WorkspacePage initialView="chat" />} />
            <Route path="/chat" element={<WorkspacePage initialView="chat" />} />

            {/* Workspace and tool views */}
            <Route path="/workshop" element={<WorkspacePage initialView="workshop" />} />
            <Route path="/voice" element={<WorkspacePage initialView="voice" />} />
            <Route path="/dashboard" element={<WorkspacePage initialView="dashboard" />} />

            {/* Profile and settings */}
            <Route path="/app/profile" element={<WorkspacePage initialView="profile" />} />
            <Route path="/app/settings" element={<WorkspacePage initialView="settings" />} />
            <Route path="/profile" element={<WorkspacePage initialView="profile" />} />
            <Route path="/settings" element={<WorkspacePage initialView="settings" />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
