import { StrictMode } from 'react'
import ErrorBoundary from './components/common/ErrorBoundary'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'

import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import 'react-toastify/dist/ReactToastify.css'
// Custom CSS
import './assets/css/style.css'
import './assets/css/premium-style.css'

import App from './App.jsx'

import { AttendanceProvider } from './context/AttendanceContext'
import { EmployeeProvider } from './context/EmployeeContext'
import { ToastContainer } from 'react-toastify'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <AttendanceProvider>
          <EmployeeProvider>
            <ThemeProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ThemeProvider>
          </EmployeeProvider>
        </AttendanceProvider>
        <ToastContainer position="top-right" autoClose={3000} />
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
)
