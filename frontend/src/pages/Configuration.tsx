import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Settings, Save, Eye, EyeOff, ChevronDown, ChevronRight, KeyRound, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

const SECTIONS: { title: string; keys: string[] }[] = [
  { title: 'Agent Identity', keys: ['first_line', 'agent_instructions'] },
  { title: 'Gemini Live Runtime', keys: ['gemini_live_model', 'gemini_live_voice', 'gemini_live_temperature', 'gemini_live_language', 'gemini_live_preflight_enabled', 'gemini_live_preflight_timeout', 'gemini_live_connect_timeout', 'gemini_live_connect_retries', 'gemini_live_input_transcription_enabled', 'gemini_live_output_transcription_enabled', 'gemini_tts_model'] },
  { title: 'Session & Behavior', keys: ['lang_preset', 'max_turns', 'user_away_timeout', 'session_close_transcript_timeout'] },
  { title: 'LiveKit / SIP', keys: ['livekit_url', 'livekit_api_key', 'livekit_api_secret', 'sip_trunk_id'] },
  { title: 'Google / Vertex AI', keys: ['google_api_key', 'google_genai_use_vertexai', 'google_cloud_project', 'google_cloud_location', 'google_application_credentials'] },
  { title: 'Supabase', keys: ['supabase_url', 'supabase_key'] },
  { title: 'Payments', keys: ['razorpay_key_id', 'razorpay_key_secret'] },
  { title: 'Customer Messages', keys: ['twilio_account_sid', 'twilio_auth_token', 'twilio_from_number', 'twilio_whatsapp_from'] },
  { title: 'Telegram Notifications', keys: ['telegram_bot_token', 'telegram_chat_id'] },
  { title: 'Knowledge Base', keys: ['kb_enabled', 'kb_backend', 'kb_data_dir', 'kb_top_k', 'kb_similarity_threshold', 'kb_context_char_budget', 'kb_live_timeout_ms', 'kb_live_context_char_budget', 'kb_chunk_size', 'kb_chunk_overlap', 'kb_embedding_provider', 'kb_embedding_model', 'kb_index_kind', 'kb_rerank_enabled'] },
];

const SECRET_KEYS = new Set(['livekit_api_key', 'livekit_api_secret', 'google_api_key', 'google_application_credentials', 'telegram_bot_token', 'supabase_key', 'razorpay_key_id', 'razorpay_key_secret', 'twilio_account_sid', 'twilio_auth_token']);
const CREDENTIAL_SECTIONS = new Set(['LiveKit / SIP', 'Google / Vertex AI', 'Supabase', 'Payments', 'Customer Messages', 'Telegram Notifications']);

const LABELS: Record<string, string> = {
  first_line: 'Opening Greeting', agent_instructions: 'Agent Instructions',
  gemini_live_model: 'Live Model', gemini_live_voice: 'Voice', gemini_live_temperature: 'Temperature',
  gemini_live_language: 'Language', gemini_live_preflight_enabled: 'Preflight Enabled',
  gemini_live_preflight_timeout: 'Preflight Timeout (s)', gemini_live_connect_timeout: 'Connect Timeout (s)',
  gemini_live_connect_retries: 'Connect Retries', gemini_live_input_transcription_enabled: 'Input Transcription',
  gemini_live_output_transcription_enabled: 'Output Transcription', gemini_tts_model: 'TTS Model',
  lang_preset: 'Language Preset', max_turns: 'Max Turns',
  user_away_timeout: 'User Away Timeout (s)', session_close_transcript_timeout: 'Session Close Timeout (s)',
  livekit_url: 'LiveKit URL', livekit_api_key: 'LiveKit API Key', livekit_api_secret: 'LiveKit Secret', sip_trunk_id: 'SIP Trunk ID',
  google_api_key: 'Google API Key', google_genai_use_vertexai: 'Use Vertex AI', google_cloud_project: 'Cloud Project',
  google_cloud_location: 'Cloud Location', google_application_credentials: 'Application Credentials',
  supabase_url: 'Supabase URL', supabase_key: 'Supabase Anon Key',
  razorpay_key_id: 'Razorpay Key ID', razorpay_key_secret: 'Razorpay Secret',
  twilio_account_sid: 'Twilio Account SID', twilio_auth_token: 'Twilio Auth Token',
  twilio_from_number: 'SMS From Number', twilio_whatsapp_from: 'WhatsApp From Number',
  telegram_bot_token: 'Bot Token', telegram_chat_id: 'Chat ID',
  kb_enabled: 'KB Enabled', kb_backend: 'Backend', kb_data_dir: 'Data Directory', kb_top_k: 'Top K',
  kb_similarity_threshold: 'Similarity Threshold', kb_context_char_budget: 'Context Budget',
  kb_live_timeout_ms: 'Live Timeout (ms)', kb_live_context_char_budget: 'Live Context Budget',
  kb_chunk_size: 'Chunk Size', kb_chunk_overlap: 'Chunk Overlap',
  kb_embedding_provider: 'Embedding Provider', kb_embedding_model: 'Embedding Model',
  kb_index_kind: 'Index Kind', kb_rerank_enabled: 'Reranking',
};

export default function Configuration() {
  const [config, setConfig] = useState<any>(null);
  const [dirty, setDirty] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set(['Knowledge Base', 'Telegram Notifications']));
  const [developerToken, setDeveloperToken] = useState(localStorage.getItem('ckt_developer_token') || '');

  useEffect(() => {
    api.getConfig()
      .then(r => setConfig(r))
      .finally(() => setLoading(false));
  }, []);

  const val = (k: string) => (dirty[k] !== undefined ? dirty[k] : config?.[k]);
  const set = (k: string, v: any) => setDirty((d: any) => ({ ...d, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const payload: any = { ...dirty };
      // Don't send back masked secrets
      for (const k of SECRET_KEYS) {
        if (payload[k] === '********' || payload[k] === '') delete payload[k];
      }
      await api.saveConfig(payload);
      toast.success('Configuration saved');
      const fresh = await api.getConfig();
      setConfig(fresh);
      setDirty({});
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const hasDirty = Object.keys(dirty).length > 0;
  const isDeveloper = Boolean(config?._developer_mode);

  const unlockDeveloper = async () => {
    localStorage.setItem('ckt_developer_token', developerToken.trim());
    setLoading(true);
    try {
      const fresh = await api.getConfig();
      setConfig(fresh);
      setDirty({});
      toast.success(fresh?._developer_mode ? 'Developer access unlocked' : 'Developer token was not accepted');
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  const lockDeveloper = async () => {
    localStorage.removeItem('ckt_developer_token');
    setDeveloperToken('');
    setLoading(true);
    try {
      const fresh = await api.getConfig();
      setConfig(fresh);
      setDirty({});
      toast.success('Developer mode locked');
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  const visibleSections = SECTIONS.filter(sec => isDeveloper || !CREDENTIAL_SECTIONS.has(sec.title));

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text3)', paddingTop: 60, justifyContent: 'center' }}>
      <span className="spinner" /> Loading configuration...
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h1 className="section-title">Configuration</h1>
        <button className="btn btn-primary" onClick={save} disabled={saving || !hasDirty}>
          {saving ? <span className="spinner" /> : <Save size={14} />}
          {hasDirty ? 'Save Changes' : 'No Changes'}
        </button>
      </div>

      {isDeveloper ? (
        <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <KeyRound size={15} style={{ color: 'var(--yellow)' }} /> Developer mode unlocked
            </div>
            <p style={{ color: 'var(--text2)', fontSize: 13, marginTop: 4 }}>
              Credential fields are visible. You can lock developer mode to return the UI to client-safe mode.
            </p>
          </div>
          <div>
            <button className="btn btn-ghost" onClick={lockDeveloper}>
              <Lock size={14} /> Lock developer mode
            </button>
          </div>
        </div>
      ) : (
        <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <Lock size={15} style={{ color: 'var(--accent)' }} /> Client-safe mode
            </div>
            <p style={{ color: 'var(--text2)', fontSize: 13, marginTop: 4 }}>
              Credential fields are hidden. Developers can unlock them with the configured developer token.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, minWidth: 260, flexWrap: 'wrap' }}>
            <input
              type="password"
              value={developerToken}
              onChange={e => setDeveloperToken(e.target.value)}
              placeholder="Developer token"
            />
            <button className="btn btn-ghost" onClick={unlockDeveloper}>
              <KeyRound size={14} /> Unlock
            </button>
          </div>
        </div>
      )}

      {hasDirty && (
        <div style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.3)', borderRadius: 8, padding: '10px 16px', fontSize: 13, color: 'var(--yellow)' }}>
          You have unsaved changes — click Save to apply.
        </div>
      )}

      {visibleSections.map(sec => {
        const isCollapsed = collapsed.has(sec.title);
        return (
          <div key={sec.title} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <button
              onClick={() => setCollapsed(s => { const n = new Set(s); n.has(sec.title) ? n.delete(sec.title) : n.add(sec.title); return n; })}
              style={{ width: '100%', padding: '14px 20px', background: 'none', border: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
            >
              <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>
                <Settings size={13} style={{ marginRight: 8, verticalAlign: 'middle', color: 'var(--accent)' }} />
                {sec.title}
              </span>
              {isCollapsed ? <ChevronRight size={15} style={{ color: 'var(--text3)' }} /> : <ChevronDown size={15} style={{ color: 'var(--text3)' }} />}
            </button>

            {!isCollapsed && (
              <div style={{ padding: '4px 20px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
                {sec.keys.map(k => {
                  const v = val(k);
                  const isSecret = SECRET_KEYS.has(k);
                  const isMasked = isSecret && v === '********';
                  const isBool = typeof v === 'boolean' || v === 'true' || v === 'false';
                  const isNum = typeof v === 'number';
                  const isLong = k === 'first_line' || k === 'agent_instructions';

                  return (
                    <div key={k} className="form-group" style={isLong ? { gridColumn: '1 / -1' } : {}}>
                      <label className="label">{LABELS[k] || k}</label>
                      {isBool ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <input
                            type="checkbox"
                            checked={v === true || v === 'true'}
                            onChange={e => set(k, e.target.checked)}
                            style={{ width: 'auto', accentColor: 'var(--accent)' }}
                            id={`chk_${k}`}
                          />
                          <label htmlFor={`chk_${k}`} style={{ fontSize: 13, color: 'var(--text2)', cursor: 'pointer', margin: 0 }}>
                            {v === true || v === 'true' ? 'Enabled' : 'Disabled'}
                          </label>
                        </div>
                      ) : isLong ? (
                        <textarea
                          value={v ?? ''}
                          onChange={e => set(k, e.target.value)}
                          rows={k === 'agent_instructions' ? 5 : 3}
                          placeholder={k === 'first_line' ? 'Agent opening line...' : 'Additional agent instructions...'}
                        />
                      ) : (
                        <div style={{ position: 'relative' }}>
                          <input
                            type={isSecret && !revealed.has(k) ? 'password' : isNum ? 'number' : 'text'}
                            value={isMasked ? '••••••••' : (v ?? '')}
                            onChange={e => !isMasked && set(k, isNum ? Number(e.target.value) : e.target.value)}
                            readOnly={isMasked}
                            style={{ paddingRight: isSecret ? 36 : undefined, fontFamily: (k.includes('url') || k.includes('key') || k.includes('id')) ? 'JetBrains Mono, monospace' : undefined, fontSize: 13 }}
                            placeholder={isMasked ? 'Already configured — clear to change' : undefined}
                          />
                          {isSecret && (
                            <button
                              onClick={() => {
                                if (isMasked) { set(k, ''); }
                                else { setRevealed(r => { const n = new Set(r); n.has(k) ? n.delete(k) : n.add(k); return n; }); }
                              }}
                              style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text3)', padding: 4 }}
                            >
                              {isMasked ? <Edit2 size={13} /> : revealed.has(k) ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Inline Edit2 icon to avoid extra import confusion
function Edit2({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
