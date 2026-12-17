import { useEffect } from 'react'
import { Route, Routes, Outlet, useLocation } from 'react-router-dom'
import './App.css'
import './dashboard/dashboard.css'
import './dashboard/profile/profile.css'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import DashboardLayout from './dashboard/DashboardLayout'
import DashboardOverviewPage from './dashboard/pages/DashboardOverviewPage'
import DashboardPlaceholderPage from './dashboard/pages/DashboardPlaceholderPage'
import BusinessProfilePage from './dashboard/pages/BusinessProfilePage'
import SavedTendersPage from './dashboard/pages/SavedTendersPage'
import SchemesPage from './dashboard/pages/SchemesPage'
import TendersPage from './dashboard/pages/TendersPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import RequireAuth from './auth/RequireAuth'
import AuthPage from './pages/AuthPage'
import {
  ClipboardCheck,
  Settings,
} from 'lucide-react'

function ScrollManager() {
  const { hash, pathname } = useLocation()

  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
      })
    } else {
      window.scrollTo(0, 0)
    }
  }, [hash, pathname])

  return null
}

function MarketingLayout() {
  return (
    <>
      <ScrollManager />
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<MarketingLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<DashboardOverviewPage />} />
        <Route path="tenders" element={<TendersPage />} />
        <Route element={<RequireAuth />}>
          <Route path="saved" element={<SavedTendersPage />} />
          <Route
            path="eligibility"
            element={
              <DashboardPlaceholderPage
                action={{ label: 'Find Tenders', to: '/dashboard/tenders' }}
                description="Reviewing tender requirements alongside a business profile will be available in a future step."
                eyebrow="Requirements review"
                icon={ClipboardCheck}
                title="Eligibility Checker"
              />
            }
          />
          <Route path="schemes" element={<SchemesPage />} />
          <Route path="profile" element={<BusinessProfilePage />} />
          <Route
            path="settings"
            element={
              <DashboardPlaceholderPage
                action={{ label: 'Back to Overview', to: '/dashboard' }}
                description="Account and notification settings are not connected in this preview."
                eyebrow="Workspace preferences"
                icon={Settings}
                title="Settings"
              />
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
