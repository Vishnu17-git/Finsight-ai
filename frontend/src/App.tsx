import { AppRouter } from './app/AppRouter'
import { AuthProvider } from './features/auth/context/AuthContext'
import './App.css'

export default function App() {
  return <AuthProvider><AppRouter /></AuthProvider>
}
