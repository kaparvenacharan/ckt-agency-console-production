import { useState } from 'react';
import { api } from '../lib/api';
import { Radio, Send, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Outbound() {
  const [tab, setTab] = useState<'single' | 'bulk'>('single');
  const [single, setSingle] = useState({ phone_number: '', first_message: '', metadata: '' });
  const [bulk, setBulk] = useState({ numbers: '', first_message: '', metadata: '' });
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const setSingleF = (k: string) => (e: any) => setSingle(f => ({ ...f, [k]: e.target.value }));
  const setBulkF = (k: string) => (e: any) => setBulk(f => ({ ...f, [k]: e.target.value }));

  const dispatchSingle = async () => {
    if (!single.phone_number) { toast.error('Phone number required'); return; }
    setLoading(true);
    setResults([]);
    try {
      const r = await api.callSingle({
        phone_number: single.phone_number,
        first_message: single.first_message || undefined,
        metadata: single.metadata ? JSON.parse(single.metadata) : undefined,
      });
      setResults([{ phone: single.phone_number, ...r, success: true }]);
      toast.success('Call dispatched');
    } catch (e: any) {
      setResults([{ phone: single.phone_number, error: e.message, success: false }]);
      toast.error(e.message);
    }
    setLoading(false);
  };

  const dispatchBulk = async () => {
    const lines = bulk.numbers.split('\n').map(s => s.trim()).filter(Boolean);
    if (lines.length === 0) { toast.error('Enter at least one number'); return; }
    setLoading(true);
    setResults([]);
    try {
      const r = await api.callBulk({
        phone_numbers: lines,
        first_message: bulk.first_message || undefined,
      });
      const arr = Array.isArray(r) ? r : r?.results || [];
      setResults(arr);
      toast.success(`Dispatched ${lines.length} calls`);
    } catch (e: any) {
      toast.error(e.message);
    }
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 className="section-title">Outbound Calls</h1>
        <p style={{ color: 'var(--text3)', fontSize: 13, marginTop: 4 }}>Dispatch AI voice agent calls to single or multiple numbers</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 4, width: 'fit-content' }}>
        {(['single', 'bulk'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '7px 20px', borderRadius: 6, border: 'none', fontSize: 13, fontWeight: 500,
            background: tab === t ? 'var(--accent)' : 'transparent',
            color: tab === t ? 'white' : 'var(--text2)',
          }}>
            {t === 'single' ? 'Single Call' : 'Bulk Dispatch'}
          </button>
        ))}
      </div>

      {tab === 'single' && (
        <div className="card" style={{ maxWidth: 520 }}>
          <div style={{ fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={16} style={{ color: 'var(--accent)' }} /> Single Call
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="label">Phone Number *</label>
              <input value={single.phone_number} onChange={setSingleF('phone_number')} placeholder="+1 (555) 000-0000" className="font-mono" />
            </div>
            <div className="form-group">
              <label className="label">First Message (optional)</label>
              <textarea value={single.first_message} onChange={setSingleF('first_message')} rows={2} placeholder="Override the default greeting..." />
            </div>
            <div className="form-group">
              <label className="label">Metadata (JSON, optional)</label>
              <textarea value={single.metadata} onChange={setSingleF('metadata')} rows={2} placeholder='{"lead_source": "website"}' className="font-mono" style={{ fontSize: 12 }} />
            </div>
            <button className="btn btn-primary" onClick={dispatchSingle} disabled={loading} style={{ alignSelf: 'flex-start' }}>
              {loading ? <span className="spinner" /> : <Send size={14} />} Dispatch Call
            </button>
          </div>
        </div>
      )}

      {tab === 'bulk' && (
        <div className="card" style={{ maxWidth: 520 }}>
          <div style={{ fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={16} style={{ color: 'var(--accent)' }} /> Bulk Dispatch
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="label">Phone Numbers * (one per line)</label>
              <textarea value={bulk.numbers} onChange={setBulkF('numbers')} rows={6} placeholder={"+1 (555) 000-0001\n+1 (555) 000-0002\n+91XXXXXXXXXX"} className="font-mono" style={{ fontSize: 12 }} />
            </div>
            <div className="form-group">
              <label className="label">First Message (optional)</label>
              <textarea value={bulk.first_message} onChange={setBulkF('first_message')} rows={2} placeholder="Override the default greeting..." />
            </div>
            <button className="btn btn-primary" onClick={dispatchBulk} disabled={loading} style={{ alignSelf: 'flex-start' }}>
              {loading ? <span className="spinner" /> : <Send size={14} />} Dispatch All
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>Dispatch Results</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {results.map((r, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 14px', borderRadius: 8,
                background: r.success ? 'rgba(74,222,128,0.05)' : 'rgba(248,113,113,0.05)',
                border: `1px solid ${r.success ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.2)'}`,
              }}>
                {r.success ? <CheckCircle2 size={16} style={{ color: 'var(--green)', flexShrink: 0 }} /> : <XCircle size={16} style={{ color: 'var(--red)', flexShrink: 0 }} />}
                <span className="font-mono" style={{ fontSize: 13 }}>{r.phone || r.phone_number}</span>
                {r.error && <span style={{ fontSize: 12, color: 'var(--red)' }}>{r.error}</span>}
                {r.room_name && <span style={{ fontSize: 12, color: 'var(--text3)' }}>Room: {r.room_name}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
