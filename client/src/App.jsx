import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext.jsx';
import AppLayout from './components/AppLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import WalletPage from './pages/WalletPage.jsx';
import StudentUpdateProfile from './pages/StudentUpdateProfile.jsx';
import StudentProgram from './pages/StudentProgram.jsx';
import StudentProgress from './pages/StudentProgress.jsx';
import CheckinReputationPage from './pages/CheckinReputationPage.jsx';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/wallet" element={<WalletPage />} />
            <Route path="/profile" element={<StudentUpdateProfile />} />
            <Route path="/program" element={<StudentProgram />} />
            <Route path="/progress" element={<StudentProgress />} />
            <Route path="/reputation" element={<CheckinReputationPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
