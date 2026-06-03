import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import Layout from './components/Layout';
import Toast from './components/Toast';
import LoginPage from './pages/LoginPage';
import Overview from './pages/Overview';
import CallLogs from './pages/CallLogs';
import Contacts from './pages/Contacts';
import Appointments from './pages/Appointments';
import KnowledgeBase from './pages/KnowledgeBase';
import Outbound from './pages/Outbound';
import Configuration from './pages/Configuration';
import Credits from './pages/Credits';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="spinner" />
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/logs" element={<CallLogs />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/kb" element={<KnowledgeBase />} />
        <Route path="/outbound" element={<Outbound />} />
        <Route path="/credits" element={<Credits />} />
        <Route path="/config" element={<Configuration />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toast />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
