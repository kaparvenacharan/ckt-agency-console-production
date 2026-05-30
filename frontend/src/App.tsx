import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Toast from './components/Toast';
import Overview from './pages/Overview';
import CallLogs from './pages/CallLogs';
import Contacts from './pages/Contacts';
import Appointments from './pages/Appointments';
import KnowledgeBase from './pages/KnowledgeBase';
import Outbound from './pages/Outbound';
import Configuration from './pages/Configuration';
import Credits from './pages/Credits';

export default function App() {
  return (
    <BrowserRouter>
      <Toast />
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
    </BrowserRouter>
  );
}
