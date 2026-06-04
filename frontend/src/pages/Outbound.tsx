import { useState, useRef } from 'react';
import { api } from '../lib/api';
import { Radio, Send, CheckCircle2, XCircle, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface CsvContact {
  name: string;
  phone_number: string;
  business_name: string;
}

function parseCsv(text: string): { contacts: CsvContact[]; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return { contacts: [], errors: ['CSV file is empty.'] };

  // Detect header row
  const headerLine = lines[0].toLowerCase().trim();
  const headers = headerLine.split(',').map((h) => h.trim());
  const phoneIdx = headers.indexOf('phone_number');

  // If no header detected, treat every line as a plain phone number
  if (phoneIdx === -1) {
    const contacts: CsvContact[] = [];
    const errors: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const phone = lines[i].trim();
      if (!phone) continue;
      // Skip if it looks like a header with no phone_number column
      if (i === 0 && /^[a-z_,\s]+$/i.test(phone)) {
        errors.push(`Row 1: Unrecognised header row — expected a "phone_number" column.`);
        continue;
      }
      contacts.push({ name: '', phone_number: phone, business_name: '' });
    }
    return { contacts, errors };
  }

  const nameIdx = headers.indexOf('name');
  const bizIdx = headers.indexOf('business_name');
  const contacts: CsvContact[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const phone = cols[phoneIdx] || '';
    if (!phone) {
      errors.push(`Row ${i + 1}: Missing phone_number — skipped.`);
      continue;
    }
    contacts.push({
      name: nameIdx >= 0 ? cols[nameIdx] || '' : '',
      phone_number: phone,
      business_name: bizIdx >= 0 ? cols[bizIdx] || '' : '',
    });
  }
  return { contacts, errors };
}

export default function Outbound() {
  const [tab, setTab] = useState<'single' | 'bulk'>('single');
  const [single, setSingle] = useState({ phone_number: '', lead_name: '', first_message: '', metadata: '' });
  const [bulk, setBulk] = useState({ numbers: '', first_message: '', metadata: '' });
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  // CSV state
  const [csvContacts, setCsvContacts] = useState<CsvContact[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvFileName, setCsvFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setSingleF = (k: string) => (e: any) => setSingle(f => ({ ...f, [k]: e.target.value }));
  const setBulkF = (k: string) => (e: any) => setBulk(f => ({ ...f, [k]: e.target.value }));

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const { contacts, errors } = parseCsv(text);
      setCsvContacts(contacts);
      setCsvErrors(errors);
      if (contacts.length > 0) {
        toast.success(`Parsed ${contacts.length} contact(s) from CSV`);
      }
      if (errors.length > 0) {
        toast.error(`${errors.length} row(s) had issues — see details below`);
      }
    };
    reader.readAsText(file);
    // Reset file input so re-uploading the same file triggers onChange
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearCsv = () => {
    setCsvContacts([]);
    setCsvErrors([]);
    setCsvFileName('');
  };

  const dispatchSingle = async () => {
    if (!single.phone_number) { toast.error('Phone number required'); return; }
    setLoading(true);
    setResults([]);
    try {
      const r = await api.callSingle({
        phone_number: single.phone_number,
        lead_name: single.lead_name || undefined,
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
    // If CSV contacts exist, use structured dispatch
    if (csvContacts.length > 0) {
      setLoading(true);
      setResults([]);
      try {
        const r = await api.callBulk({
          contacts: csvContacts.map((c) => ({
            phone_number: c.phone_number,
            name: c.name || undefined,
            business_name: c.business_name || undefined,
          })),
          first_message: bulk.first_message || undefined,
        });
        const arr = Array.isArray(r) ? r : r?.results || [];
        setResults(arr);
        toast.success(`Dispatched ${csvContacts.length} calls`);
      } catch (e: any) {
        toast.error(e.message);
      }
      setLoading(false);
      return;
    }

    // Fallback: plain phone numbers from textarea
    const lines = bulk.numbers.split('\n').map(s => s.trim()).filter(Boolean);
    if (lines.length === 0) { toast.error('Enter at least one number or upload a CSV'); return; }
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
              <label className="label">Lead Name (optional)</label>
              <input value={single.lead_name} onChange={setSingleF('lead_name')} placeholder="e.g. Rahul Sharma" />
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
        <div className="card" style={{ maxWidth: 600 }}>
          <div style={{ fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={16} style={{ color: 'var(--accent)' }} /> Bulk Dispatch
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* CSV Upload */}
            <div className="form-group">
              <label className="label">Upload CSV (name, phone_number, business_name)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  style={{ display: 'none' }}
                  id="csv-upload-input"
                />
                <button
                  className="btn btn-ghost"
                  onClick={() => fileInputRef.current?.click()}
                  type="button"
                >
                  <Upload size={14} /> Choose CSV
                </button>
                {csvFileName && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text2)' }}>
                    <span className="font-mono" style={{ fontSize: 12 }}>{csvFileName}</span>
                    <span style={{ color: 'var(--green)', fontWeight: 500 }}>{csvContacts.length} contact(s)</span>
                    <button
                      onClick={clearCsv}
                      style={{ background: 'none', border: 'none', color: 'var(--text3)', padding: 2, cursor: 'pointer' }}
                      title="Clear CSV"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>
                CSV columns: <code style={{ fontSize: 11 }}>name,phone_number,business_name</code> — business_name is optional
              </div>
            </div>

            {/* CSV Errors */}
            {csvErrors.length > 0 && (
              <div style={{ background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 8, padding: '10px 14px' }}>
                {csvErrors.map((err, i) => (
                  <div key={i} style={{ fontSize: 12, color: 'var(--red)', lineHeight: 1.6 }}>{err}</div>
                ))}
              </div>
            )}

            {/* CSV Preview table */}
            {csvContacts.length > 0 && (
              <div className="table-wrap" style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Phone Number</th>
                      <th>Business Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {csvContacts.map((c, i) => (
                      <tr key={i}>
                        <td style={{ fontSize: 12, color: 'var(--text3)' }}>{i + 1}</td>
                        <td>{c.name || <span style={{ color: 'var(--text3)' }}>—</span>}</td>
                        <td className="font-mono" style={{ fontSize: 12 }}>{c.phone_number}</td>
                        <td>{c.business_name || <span style={{ color: 'var(--text3)' }}>—</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Separator when CSV is loaded */}
            {csvContacts.length > 0 && (
              <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text3)', padding: '4px 0' }}>
                — or enter numbers manually below —
              </div>
            )}

            {/* Existing textarea */}
            <div className="form-group">
              <label className="label">Phone Numbers {csvContacts.length === 0 ? '* ' : ''}(one per line)</label>
              <textarea
                value={bulk.numbers}
                onChange={setBulkF('numbers')}
                rows={6}
                placeholder={"+1 (555) 000-0001\n+1 (555) 000-0002\n+91XXXXXXXXXX"}
                className="font-mono"
                style={{ fontSize: 12, opacity: csvContacts.length > 0 ? 0.5 : 1 }}
                disabled={csvContacts.length > 0}
              />
              {csvContacts.length > 0 && (
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                  Textarea disabled while CSV is loaded. Clear the CSV above to use manual input.
                </div>
              )}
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
