import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Search, Users, Phone, Calendar } from 'lucide-react';

export default function Contacts() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.getContacts({ limit: 200 })
      .then(r => setContacts(Array.isArray(r) ? r : r?.contacts || r?.data || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase();
    return !q || (c.name || c.caller_name || '').toLowerCase().includes(q) || (c.phone || c.caller_phone || '').includes(q);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="section-title">Contacts</h1>
          <p style={{ color: 'var(--text3)', fontSize: 13, marginTop: 4 }}>Derived from call history and appointments</p>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)' }} />
          <input placeholder="Search contacts..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32, width: 220 }} />
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Total Calls</th>
                <th>Appointments</th>
                <th>Last Seen</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}><span className="spinner" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Users size={28} /><br />No contacts found</div></td></tr>
              ) : filtered.map((c, i) => {
                const name = c.name || c.caller_name || 'Unknown';
                const phone = c.phone || c.caller_phone || '—';
                const calls = c.total_calls ?? c.call_count ?? '—';
                const appts = c.appointment_count ?? c.appointments ?? '—';
                const lastSeen = c.last_seen || c.last_call_at;
                const booked = c.booked || c.has_appointment;
                return (
                  <tr key={i}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: '50%',
                          background: `hsl(${name.charCodeAt(0) * 7}, 40%, 25%)`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12, fontWeight: 600, color: 'var(--text2)',
                          flexShrink: 0,
                        }}>
                          {name[0]?.toUpperCase() || '?'}
                        </div>
                        {name}
                      </div>
                    </td>
                    <td><span className="font-mono" style={{ fontSize: 12 }}>{phone}</span></td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Phone size={11} style={{ color: 'var(--text3)' }} />{calls}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={11} style={{ color: 'var(--text3)' }} />{appts}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>{lastSeen ? new Date(lastSeen).toLocaleDateString() : '—'}</td>
                    <td>{booked ? <span className="badge badge-green">Booked</span> : <span className="badge badge-purple">Lead</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
