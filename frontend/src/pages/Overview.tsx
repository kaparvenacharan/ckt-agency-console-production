import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { PhoneCall, Calendar, Activity, Clock, CheckCircle2, Wallet } from 'lucide-react';

interface Stats {
  total_calls?: number;
  calls_today?: number;
  bookings_today?: number;
  total_bookings?: number;
  avg_duration?: number;
  credit_balance?: number;
  recent_calls?: any[];
  recent_appointments?: any[];
}

export default function Overview() {
  const [stats, setStats] = useState<Stats>({});
  const [health, setHealth] = useState<any>(null);
  const [setup, setSetup] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.getStats().then(setStats),
      api.health().then(setHealth),
      api.setupStatus().then(setSetup),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text3)', paddingTop: 60, justifyContent: 'center' }}>
      <span className="spinner" /> Loading dashboard...
    </div>
  );

  const isHealthy = health?.status === 'ok';
  const isSetup = setup?.status === 'ok';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Header */}
      <div>
        <h1 className="section-title" style={{ fontSize: 26 }}>Overview</h1>
        <p style={{ color: 'var(--text3)', marginTop: 4, fontSize: 13 }}>CKT Agency Voice Agent Console</p>
      </div>

      {/* System status bar */}
      <div className="card" style={{ padding: '14px 20px', display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <StatusBadge label="Backend API" ok={isHealthy} />
        <StatusBadge label="Setup" ok={isSetup} />
        {setup?.livekit_configured !== undefined && (
          <StatusBadge label="LiveKit" ok={setup.livekit_configured} />
        )}
        {setup?.supabase_configured !== undefined && (
          <StatusBadge label="Supabase" ok={setup.supabase_configured} />
        )}
        {setup?.google_configured !== undefined && (
          <StatusBadge label="Gemini" ok={setup.google_configured} />
        )}
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
        <StatCard icon={PhoneCall} label="Total Calls" value={stats.total_calls ?? '—'} color="var(--accent)" />
        <StatCard icon={Activity} label="Calls Today" value={stats.calls_today ?? '—'} color="var(--green)" />
        <StatCard icon={Calendar} label="Bookings Today" value={stats.bookings_today ?? '—'} color="var(--yellow)" />
        <StatCard icon={CheckCircle2} label="Total Bookings" value={stats.total_bookings ?? '—'} color="var(--accent2)" />
        <StatCard icon={Wallet} label="Call Cost" value="Rs 4/min" color="var(--green)" />
        <StatCard icon={Wallet} label="Credits" value={`Rs ${stats.credit_balance ?? 0}`} color="var(--accent)" />
        {stats.avg_duration !== undefined && (
          <StatCard icon={Clock} label="Avg Duration" value={`${Math.round(stats.avg_duration)}s`} color="var(--text2)" />
        )}
      </div>

      {/* Recent activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <RecentCalls calls={stats.recent_calls || []} />
        <RecentAppointments appts={stats.recent_appointments || []} />
      </div>
    </div>
  );
}

function StatusBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span className={`dot ${ok ? 'dot-green animate-pulse-soft' : 'dot-red'}`} />
      <span style={{ fontSize: 12, color: ok ? 'var(--text2)' : 'var(--red)' }}>{label}</span>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: any) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 500 }}>{label}</span>
        <Icon size={16} style={{ color }} />
      </div>
      <div className="font-display" style={{ fontSize: 28, fontWeight: 800, color: 'var(--text)' }}>{value}</div>
    </div>
  );
}

function RecentCalls({ calls }: { calls: any[] }) {
  return (
    <div className="card">
      <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
        <PhoneCall size={14} style={{ color: 'var(--accent)' }} /> Recent Calls
      </div>
      {calls.length === 0 ? (
        <div className="empty-state" style={{ padding: '24px 0' }}>No calls yet</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {calls.slice(0, 6).map((c, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text)' }}>{c.caller_name || c.caller_phone || c.phone_number || 'Unknown'}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{c.caller_phone || c.phone_number || ''}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                {(c.booked || c.was_booked) && <span className="badge badge-green" style={{ fontSize: 10 }}>Booked</span>}
                <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>
                  {c.created_at ? new Date(c.created_at).toLocaleDateString() : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RecentAppointments({ appts }: { appts: any[] }) {
  return (
    <div className="card">
      <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Calendar size={14} style={{ color: 'var(--yellow)' }} /> Recent Appointments
      </div>
      {appts.length === 0 ? (
        <div className="empty-state" style={{ padding: '24px 0' }}>No appointments yet</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {appts.slice(0, 6).map((a, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text)' }}>{a.contact_name || 'Unknown'}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{a.contact_phone || ''}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className={`badge ${a.status === 'scheduled' ? 'badge-green' : a.status === 'cancelled' ? 'badge-red' : 'badge-yellow'}`} style={{ fontSize: 10 }}>
                  {a.status}
                </span>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>
                  {a.scheduled_start ? new Date(a.scheduled_start).toLocaleDateString() : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
