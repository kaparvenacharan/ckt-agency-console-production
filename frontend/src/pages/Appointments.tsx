import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Calendar, Plus, Edit2, XCircle } from 'lucide-react';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Appointments() {
  const [appts, setAppts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [cancelling, setCancelling] = useState<any>(null);

  const load = () => {
    setLoading(true);
    api.getAppointments({ limit: 100 })
      .then(r => setAppts(Array.isArray(r) ? r : r?.appointments || r?.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id: string, reason: string) => {
    try {
      await api.cancelAppointment(id, reason);
      toast.success('Appointment cancelled');
      setCancelling(null);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="section-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={14} /> New Appointment
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Contact</th>
                <th>Phone</th>
                <th>Start</th>
                <th>End</th>
                <th>Status</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}><span className="spinner" /></td></tr>
              ) : appts.length === 0 ? (
                <tr><td colSpan={7}><div className="empty-state"><Calendar size={28} /><br />No appointments yet</div></td></tr>
              ) : appts.map((a, i) => (
                <tr key={i}>
                  <td>{a.contact_name || a.title || 'Unknown'}</td>
                  <td><span className="font-mono" style={{ fontSize: 12 }}>{a.contact_phone || '—'}</span></td>
                  <td style={{ fontSize: 12 }}>{a.scheduled_start ? new Date(a.scheduled_start).toLocaleString() : '—'}</td>
                  <td style={{ fontSize: 12 }}>{a.scheduled_end ? new Date(a.scheduled_end).toLocaleString() : '—'}</td>
                  <td>
                    <span className={`badge ${a.status === 'scheduled' ? 'badge-green' : a.status === 'cancelled' ? 'badge-red' : 'badge-yellow'}`}>
                      {a.status || 'unknown'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text3)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {a.notes || '—'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => setEditing(a)} title="Edit">
                        <Edit2 size={12} />
                      </button>
                      {a.status !== 'cancelled' && (
                        <button className="btn btn-danger" style={{ padding: '4px 8px' }} onClick={() => setCancelling(a)} title="Cancel">
                          <XCircle size={12} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <AppointmentModal
          title="New Appointment"
          onClose={() => setShowCreate(false)}
          onSave={async (data: any) => {
            await api.createAppointment(data);
            toast.success('Appointment created');
            setShowCreate(false);
            load();
          }}
        />
      )}

      {editing && (
        <AppointmentModal
          title="Edit Appointment"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={async (data: any) => {
            await api.updateAppointment(editing.id, data);
            toast.success('Appointment updated');
            setEditing(null);
            load();
          }}
        />
      )}

      {cancelling && (
        <CancelModal
          appt={cancelling}
          onClose={() => setCancelling(null)}
          onConfirm={(reason: string) => handleCancel(cancelling.id, reason)}
        />
      )}
    </div>
  );
}

function AppointmentModal({ title, initial, onClose, onSave }: any) {
  const [form, setForm] = useState({
    contact_name: initial?.contact_name || '',
    contact_phone: initial?.contact_phone || '',
    scheduled_start: initial?.scheduled_start ? initial.scheduled_start.slice(0, 16) : '',
    scheduled_end: initial?.scheduled_end ? initial.scheduled_end.slice(0, 16) : '',
    notes: initial?.notes || '',
    status: initial?.status || 'scheduled',
    timezone: initial?.timezone || 'Asia/Kolkata',
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.contact_name || !form.scheduled_start || !form.scheduled_end) {
      toast.error('Name, start and end time required'); return;
    }
    setSaving(true);
    try {
      await onSave({ ...form, scheduled_start: new Date(form.scheduled_start).toISOString(), scheduled_end: new Date(form.scheduled_end).toISOString() });
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal title={title} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="label">Contact Name *</label>
          <input value={form.contact_name} onChange={set('contact_name')} placeholder="John Doe" />
        </div>
        <div className="form-group">
          <label className="label">Phone</label>
          <input value={form.contact_phone} onChange={set('contact_phone')} placeholder="+91XXXXXXXXXX" className="font-mono" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label className="label">Start Time *</label>
            <input type="datetime-local" value={form.scheduled_start} onChange={set('scheduled_start')} />
          </div>
          <div className="form-group">
            <label className="label">End Time *</label>
            <input type="datetime-local" value={form.scheduled_end} onChange={set('scheduled_end')} />
          </div>
        </div>
        <div className="form-group">
          <label className="label">Timezone</label>
          <select value={form.timezone} onChange={set('timezone')}>
            <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
            <option value="America/New_York">America/New_York (EST)</option>
            <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
        {initial && (
          <div className="form-group">
            <label className="label">Status</label>
            <select value={form.status} onChange={set('status')}>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="no_show">No Show</option>
            </select>
          </div>
        )}
        <div className="form-group">
          <label className="label">Notes</label>
          <textarea value={form.notes} onChange={set('notes')} rows={3} placeholder="Optional notes..." />
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            {saving ? <span className="spinner" /> : null} Save
          </button>
        </div>
      </div>
    </Modal>
  );
}

function CancelModal({ appt, onClose, onConfirm }: any) {
  const [reason, setReason] = useState('Cancelled by admin');
  const [loading, setLoading] = useState(false);
  return (
    <Modal title="Cancel Appointment" onClose={onClose}>
      <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>
        Cancel appointment for <strong>{appt.contact_name}</strong>?
      </p>
      <div className="form-group" style={{ marginBottom: 20 }}>
        <label className="label">Reason</label>
        <input value={reason} onChange={e => setReason(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onClose}>Keep</button>
        <button className="btn btn-danger" disabled={loading} onClick={async () => {
          setLoading(true);
          await onConfirm(reason);
          setLoading(false);
        }}>
          {loading ? <span className="spinner" /> : null} Cancel Appointment
        </button>
      </div>
    </Modal>
  );
}
