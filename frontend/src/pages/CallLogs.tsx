import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Search, Download, ChevronRight, Phone, Clock } from 'lucide-react';
import Modal from '../components/Modal';

export default function CallLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [tLoading, setTLoading] = useState(false);

  const load = () => {
    setLoading(true);
    api.getLogs({ limit: 100 })
      .then(r => setLogs(Array.isArray(r) ? r : r?.logs || r?.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = logs.filter(l => {
    const q = search.toLowerCase();
    return !q || (l.caller_name || '').toLowerCase().includes(q) || (l.caller_phone || '').includes(q);
  });

  const openLog = async (log: any) => {
    setSelected(log);
    setTranscript('');
    setTLoading(true);
    try {
      const t = await api.getTranscript(log.id || log.log_id);
      setTranscript(typeof t === 'string' ? t : JSON.stringify(t, null, 2));
    } catch { setTranscript('Transcript not available.'); }
    finally { setTLoading(false); }
  };

  const downloadTranscript = () => {
    const blob = new Blob([transcript], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `transcript-${selected?.id || 'log'}.txt`;
    a.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h1 className="section-title">Call Logs</h1>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)' }} />
          <input
            placeholder="Search caller name or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 32, width: 240 }}
          />
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Caller</th>
                <th>Phone</th>
                <th>Duration</th>
                <th>Date</th>
                <th>Booked</th>
                <th>Summary</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}><span className="spinner" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7}><div className="empty-state"><Phone size={28} /><br />No call logs found</div></td></tr>
              ) : filtered.map((log, i) => (
                <tr key={i} style={{ cursor: 'pointer' }} onClick={() => openLog(log)}>
                  <td>{log.caller_name || <span style={{ color: 'var(--text3)' }}>Unknown</span>}</td>
                  <td><span className="font-mono" style={{ fontSize: 12 }}>{log.caller_phone || '—'}</span></td>
                  <td>
                    {log.duration_seconds != null ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} />{Math.round(log.duration_seconds)}s
                      </span>
                    ) : '—'}
                  </td>
                  <td style={{ fontSize: 12 }}>{log.created_at ? new Date(log.created_at).toLocaleString() : '—'}</td>
                  <td>
                    {log.booked ? <span className="badge badge-green">✓ Booked</span> : <span style={{ color: 'var(--text3)', fontSize: 12 }}>—</span>}
                  </td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text3)' }}>
                    {log.summary || log.call_summary || '—'}
                  </td>
                  <td><ChevronRight size={14} style={{ color: 'var(--text3)' }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <Modal title={`Call — ${selected.caller_name || selected.caller_phone || 'Unknown'}`} onClose={() => setSelected(null)} maxWidth={640}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Info label="Phone" value={selected.caller_phone || '—'} mono />
              <Info label="Duration" value={selected.duration_seconds != null ? `${Math.round(selected.duration_seconds)}s` : '—'} />
              <Info label="Date" value={selected.created_at ? new Date(selected.created_at).toLocaleString() : '—'} />
              <Info label="Booked" value={selected.booked ? 'Yes' : 'No'} />
            </div>
            {selected.summary || selected.call_summary ? (
              <div>
                <div className="label">Summary</div>
                <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>{selected.summary || selected.call_summary}</div>
              </div>
            ) : null}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div className="label" style={{ margin: 0 }}>Transcript</div>
                {transcript && (
                  <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }} onClick={downloadTranscript}>
                    <Download size={12} /> Download
                  </button>
                )}
              </div>
              {tLoading ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text3)' }}><span className="spinner" /></div>
              ) : (
                <pre style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 14,
                  fontSize: 12,
                  fontFamily: 'JetBrains Mono, monospace',
                  color: 'var(--text2)',
                  maxHeight: 280,
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.7,
                }}>{transcript || 'No transcript available.'}</pre>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div style={{ fontSize: 13, color: 'var(--text)', fontFamily: mono ? 'JetBrains Mono, monospace' : undefined }}>{value}</div>
    </div>
  );
}
