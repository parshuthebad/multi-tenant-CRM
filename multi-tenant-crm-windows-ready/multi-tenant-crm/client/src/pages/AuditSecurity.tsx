import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Plus, ShieldCheck, Terminal, Trash2 } from 'lucide-react';
import { api } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';

interface AuditLog {
  id: string;
  action: string;
  resource: string;
  resourceId?: string | null;
  ipAddress?: string | null;
  details?: string | null;
  createdAt: string;
}

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  revoked: boolean;
  lastUsedAt?: string | null;
  createdAt: string;
}

export function AuditSecurity() {
  const { notify } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [keyName, setKeyName] = useState('');
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [logsRes, keysRes] = await Promise.all([
        api.get('/audit-logs'),
        api.get('/api-keys'),
      ]);
      setLogs(logsRes.data.logs || []);
      setKeys(keysRes.data.keys || []);
    } catch {
      notify('Failed to load security audit data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!keyName.trim()) return;
    try {
      const { data } = await api.post('/api-keys', { name: keyName.trim() });
      setNewSecret(data.secretKey);
      setKeyName('');
      notify('API key created — copy it now (shown only once)');
      await loadData();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to create API key.', 'error');
    }
  }

  async function handleRevoke(id: string) {
    try {
      await api.delete(`/api-keys/${id}`);
      notify('API key revoked', 'info');
      await loadData();
    } catch {
      notify('Failed to revoke key.', 'error');
    }
  }

  function copySecret() {
    if (!newSecret) return;
    navigator.clipboard.writeText(newSecret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        iconColor="bg-emerald-600 text-white"
        title="Security & Audit Log"
        subtitle="Immutable SOC 2-ready event trail and inbound webhook API key management."
      />

      {/* API Keys Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <KeyRound className="w-4 h-4 text-indigo-600" /> Inbound Lead Webhook API Keys
        </div>
        <p className="text-xs text-slate-500">
          Capture leads automatically from landing pages, Webflow, or Zapier using <code>POST {apiUrl}/webhooks/leads</code> with header <code>X-API-Key</code>.
        </p>

        <form onSubmit={handleCreateKey} className="flex flex-wrap gap-2.5">
          <input
            required
            placeholder="Key label (e.g. Webflow Landing Page)"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            className="flex-1 min-w-[220px] px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition">
            <Plus className="w-4 h-4" /> Generate Key
          </button>
        </form>

        {newSecret && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="text-xs font-bold text-emerald-800">Copy your new API key now — it will not be shown again:</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs bg-white px-3 py-2 rounded-lg border border-emerald-200 text-slate-800 overflow-x-auto">
                {newSecret}
              </code>
              <button onClick={copySecret} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Prefix</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Last Used</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {keys.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-4 text-center text-slate-400">No API keys created yet.</td></tr>
              ) : (
                keys.map((k) => (
                  <tr key={k.id}>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{k.name}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-500">{k.keyPrefix}...</td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${k.revoked ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {k.revoked ? 'REVOKED' : 'ACTIVE'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">{k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}</td>
                    <td className="px-3 py-2.5 text-right">
                      {!k.revoked && (
                        <button onClick={() => handleRevoke(k.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Revoke Key">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 rounded-lg bg-slate-900 text-slate-200 text-[11px] font-mono overflow-x-auto flex items-start gap-2">
          <Terminal className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
          <span>{`curl -X POST ${apiUrl}/webhooks/leads -H "Content-Type: application/json" -H "X-API-Key: <YOUR_KEY>" -d '{"name":"Jane Doe","email":"jane@acme.io","company":"Acme IO"}'`}</span>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Immutable Security Events
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400 animate-pulse">Loading audit trail...</div>
        ) : logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ShieldCheck}
              title="No security events yet"
              description="Role changes, member removals, API key operations, and webhook captures will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-3">Action</th>
                  <th className="px-3 py-3">Resource</th>
                  <th className="px-3 py-3">Details</th>
                  <th className="px-3 py-3">IP</th>
                  <th className="px-3 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-3 font-bold text-indigo-700 whitespace-nowrap">{log.action}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{log.resource}</td>
                    <td className="px-3 py-3 text-slate-700">{log.details || '—'}</td>
                    <td className="px-3 py-3 font-mono text-slate-400 whitespace-nowrap">{log.ipAddress || '—'}</td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
