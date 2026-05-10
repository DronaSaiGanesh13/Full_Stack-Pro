import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import EventPage from './pages/EventPage';
import AdminDashboard from './pages/AdminDashboard';
import LoginPage from './pages/LoginPage';
import './index.css';

export default function App() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  function handleLogout() {
    localStorage.removeItem('user');
    window.location.reload();
  }

  return (
    <BrowserRouter>
      <div className="app-wrapper">

        {/* ── Header ── */}
        <header className="app-header">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <div className="header-logo">
              <div className="logo-icon">🎓</div>
              <h1>EduTicket — Department Event Portal</h1>
            </div>
          </Link>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            {user ? (
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>👤 {user.mobileNumber}</span>
                <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>Logout</button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary" style={{ padding: '6px 16px', fontSize: '0.85rem' }}>Login</Link>
            )}
            <Link to="/admin" style={{ color: 'var(--text-subtle)', textDecoration: 'none', fontSize: '0.85rem' }}>Admin</Link>
            <div className="header-badge">🟢 Registration Open</div>
          </div>
        </header>

        {/* ── Main Routing ── */}
        <main style={{ padding: '40px 24px', flex: 1, maxWidth: 1200, width: '100%', margin: '0 auto' }}>
          <Routes>
            <Route path="/" element={
              user ? <Home /> : <Navigate to="/login" replace />
            } />
            <Route path="/events/:id" element={
              user ? <EventPage /> : <Navigate to="/login" replace />
            } />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </main>

        {/* ── Footer ── */}
        <footer className="app-footer">
          © {new Date().getFullYear()} EduTicket &nbsp;|&nbsp; Internal Department Event Booking System &nbsp;|&nbsp; All rights reserved
        </footer>

      </div>
    </BrowserRouter>
  );
}
