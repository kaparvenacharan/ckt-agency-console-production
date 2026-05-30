import { useEffect, useState, useRef } from 'react';
import { api } from '../lib/api';
import { BookOpen, Plus, Trash2, RefreshCw, Upload, Search, Globe, FileText } from 'lucide-react';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function KnowledgeBase() {
  const [sources, setSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.allSettled([
      api.kbStatus().then(setStatus),
      api.kbSources().then(r => setSources(Array.isArray(r) ? r : r?.sources || r?.items || [])),
      api.kbJobs().then(r => setJobs(Array.isArray(r) ? r : r?.jobs || r?.items || [])),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const deleteSource = async (id: string) => {
    if (!confirm('Delete this source? This cannot be undone.')) return;
    try {
      await api.deleteKbSource(id);
      toast.success('Source deleted');
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const syncSource = async (id: string) => {
    try {
      await api.syncKbSource(id);
      toast.success('Sync triggered');
      setTimeout(load, 1500);
    } catch (e: any) { toast.error(e.message); }
  };

  const doSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const r = await api.kbSearch(searchQuery);
      setSearchResults(Array.isArray(r) ? r : r?.results || r?.result?.chunk_hits || []);
    } catch (e: any) { toast.error(e.message); }
    finally { setSearching(false); }
  };

  const uploadFile = async (file: File) => {
    setUploading(true);
    try {
      await api.uploadKb(file);
      toast.success(`${file.name} uploaded`);
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="section-title">Knowledge Base</h1>
          {status && (
            <p style={{ color: 'var(--text3)', fontSize: 13, marginTop: 4 }}>
              {status.total_chunks ?? '?'} chunks · {status.total_sources ?? sources.length} sources
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input ref={fileRef} type="file" accept=".pdf,.txt,.md" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0])} />
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <span className="spinner" /> : <Upload size={14} />} Upload PDF
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Add Source
          </button>
        </div>
      </div>

      {/* Sources table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={14} style={{ color: 'var(--accent)' }} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>Sources</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Type</th><th>URL / Path</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40 }}><span className="spinner" /></td></tr>
              ) : sources.length === 0 ? (
                <tr><td colSpan={5}><div className="empty-state"><BookOpen size={28} /><br />No sources yet</div></td></tr>
              ) : sources.map((s, i) => (
                <tr key={i}>
                  <td>{s.name || s.title || 'Untitled'}</td>
                  <td>
                    <span className="badge badge-purple" style={{ gap: 4 }}>
                      {s.source_type === 'url' ? <Globe size={10} /> : <FileText size={10} />}
                      {s.source_type || s.type || 'file'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, fontFamily: 'JetBrains Mono, monospace', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.url || s.file_path || s.path || '—'}
                  </td>
                  <td>
                    <span className={`badge ${s.status === 'ready' || s.status === 'indexed' ? 'badge-green' : s.status === 'error' ? 'badge-red' : 'badge-yellow'}`}>
                      {s.status || 'unknown'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => syncSource(s.id)} title="Sync">
                        <RefreshCw size={12} />
                      </button>
                      <button className="btn btn-danger" style={{ padding: '4px 8px' }} onClick={() => deleteSource(s.id)} title="Delete">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Jobs */}
      {jobs.length > 0 && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 13 }}>Ingest Jobs</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Source</th><th>Status</th><th>Started</th><th>Chunks</th></tr></thead>
              <tbody>
                {jobs.slice(0, 10).map((j, i) => (
                  <tr key={i}>
                    <td>{j.source_name || j.source_id || '—'}</td>
                    <td><span className={`badge ${j.status === 'done' || j.status === 'completed' ? 'badge-green' : j.status === 'error' ? 'badge-red' : 'badge-yellow'}`}>{j.status}</span></td>
                    <td style={{ fontSize: 12 }}>{j.started_at ? new Date(j.started_at).toLocaleString() : '—'}</td>
                    <td>{j.chunks_created ?? j.chunk_count ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Search playground */}
      <div className="card">
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={14} style={{ color: 'var(--accent)' }} /> KB Search Playground
        </div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Test a search query..."
            onKeyDown={e => e.key === 'Enter' && doSearch()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={doSearch} disabled={searching}>
            {searching ? <span className="spinner" /> : <Search size={14} />} Search
          </button>
        </div>
        {searchResults.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {searchResults.map((r, i) => (
              <div key={i} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'JetBrains Mono, monospace' }}>{r.source || r.source_name || `Result ${i + 1}`}</span>
                  {r.score != null && <span style={{ fontSize: 11, color: 'var(--accent3)' }}>Score: {r.score.toFixed(3)}</span>}
                </div>
                <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>{r.text || r.content || r.chunk || '—'}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateSourceModal
          onClose={() => setShowCreate(false)}
          onSave={async (data: any) => {
            await api.createKbSource(data);
            toast.success('Source added');
            setShowCreate(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function CreateSourceModal({ onClose, onSave }: any) {
  const [type, setType] = useState('url');
  const [form, setForm] = useState({ name: '', url: '', source_type: 'url' });
  const [saving, setSaving] = useState(false);
  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal title="Add Knowledge Source" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="label">Type</label>
          <select value={type} onChange={e => { setType(e.target.value); setForm(f => ({ ...f, source_type: e.target.value })); }}>
            <option value="url">Website URL / Sitemap</option>
            <option value="file">File (uploaded separately)</option>
            <option value="text">Plain Text</option>
          </select>
        </div>
        <div className="form-group">
          <label className="label">Name *</label>
          <input value={form.name} onChange={set('name')} placeholder="e.g. Company FAQs" />
        </div>
        {type === 'url' && (
          <div className="form-group">
            <label className="label">URL *</label>
            <input value={form.url} onChange={set('url')} placeholder="https://example.com/sitemap.xml" className="font-mono" />
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving} onClick={async () => {
            if (!form.name) { toast.error('Name required'); return; }
            setSaving(true);
            try { await onSave(form); } catch (e: any) { toast.error(e.message); }
            finally { setSaving(false); }
          }}>
            {saving ? <span className="spinner" /> : null} Add Source
          </button>
        </div>
      </div>
    </Modal>
  );
}
