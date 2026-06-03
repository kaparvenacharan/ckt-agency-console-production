import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Settings, PhoneCall, Users, Calendar,
  BookOpen, Radio, Menu, X, Zap, Wallet, LogOut
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/logs', icon: PhoneCall, label: 'Call Logs' },
  { to: '/contacts', icon: Users, label: 'Contacts' },
  { to: '/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/kb', icon: BookOpen, label: 'Knowledge Base' },
  { to: '/outbound', icon: Radio, label: 'Outbound' },
  { to: '/credits', icon: Wallet, label: 'Credits' },
  { to: '/config', icon: Settings, label: 'Configuration' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Mobile overlay */}
      {open && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40 }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside style={{
        width: 220,
        background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, bottom: 0, left: 0,
        zIndex: 50,
        transform: open ? 'translateX(0)' : undefined,
        transition: 'transform 0.2s',
      }}
        className="hidden-mobile"
      >
        <SidebarContent onNav={() => setOpen(false)} />
      </aside>

      {/* Mobile sidebar */}
      <aside style={{
        width: 220,
        background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, bottom: 0, left: 0,
        zIndex: 50,
        transform: open ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.2s',
      }}>
        <SidebarContent onNav={() => setOpen(false)} />
      </aside>

      {/* Main content */}
      <div style={{ flex: 1, marginLeft: 220, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Mobile top bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '12px 20px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          position: 'sticky', top: 0, zIndex: 30,
        }}>
          <button
            onClick={() => setOpen(!open)}
            style={{ background: 'none', border: 'none', color: 'var(--text2)', marginRight: 12 }}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>CKT Agency</span>
        </div>

        <main style={{ flex: 1, padding: '28px 32px', maxWidth: 1200, width: '100%', margin: '0 auto' }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .hidden-mobile { display: flex !important; }
        }
        @media (max-width: 767px) {
          .hidden-mobile { display: none !important; }
          div[style*="marginLeft: 220"] { margin-left: 0 !important; }
        }
      `}</style>
    </div>
  );
}

function SidebarContent({ onNav }: { onNav: () => void }) {
  const { user, signOut } = useAuth();

  return (
    <>
      {/* Logo */}
      <div style={{
        padding: '20px 18px 16px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        <div style={{
          width: 32, height: 32,
          background: 'var(--accent)',
          borderRadius: 8,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Zap size={16} color="white" />
        </div>
        <div>
          <div className="font-display" style={{ fontWeight: 800, fontSize: 15, lineHeight: 1 }}>CKT Agency</div>
          <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2, fontFamily: 'JetBrains Mono, monospace' }}>CONSOLE</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNav}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              borderRadius: 7,
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: isActive ? 600 : 400,
              color: isActive ? 'var(--accent3)' : 'var(--text2)',
              background: isActive ? 'rgba(15,118,110,0.1)' : 'transparent',
              transition: 'all 0.1s',
            })}
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'JetBrains Mono, monospace' }}>
              {user.email}
            </span>
            <button
              onClick={signOut}
              title="Log out"
              style={{
                background: 'none', border: 'none', color: 'var(--text3)',
                padding: 4, cursor: 'pointer', flexShrink: 0,
              }}
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
        <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'JetBrains Mono, monospace' }}>
          earnwithckt.in
        </div>
      </div>
    </>
  );
}
