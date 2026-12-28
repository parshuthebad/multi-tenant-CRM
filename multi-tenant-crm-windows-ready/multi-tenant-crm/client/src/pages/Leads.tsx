import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightCircle,
  Building2,
  CheckCircle2,
  Download,
  Mail,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AvatarInitials } from '../components/Badge';
import { downloadCsv } from '../utils/csv';

interface Lead {
  id: string;
  name: string;
  email: string;
  company: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'LOST';
  assignedTo?: { id?: string; fullName: string };
}

const EMPTY_FORM = { name: '', email: '', company: '', status: 'NEW' as Lead['status'] };

export function Leads() {
  const { user } = useAuth();
  const { notify } = useToast();
  const canDelete = user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [convertTarget, setConvertTarget] = useState<Lead | null>(null);
  const [convertForm, setConvertForm] = useState({ title: '', value: '15000', stage: 'QUALIFIED' });
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<{ name: string; email: string; company: string }[]>([]);
  const [importing, setImporting] = useState(false);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => (prev.length === leads.length ? [] : leads.map((l) => l.id)));
  }

  async function handleBulkStatus(status: Lead['status']) {
    try {
      await Promise.all(selectedIds.map((id) => api.patch(`/leads/${id}`, { status })));
      notify(`Updated ${selectedIds.length} lead(s) to ${status}`);
      setSelectedIds([]);
      await loadLeads(null, true);
    } catch {
      notify('Some bulk updates failed.', 'error');
    }
  }

  async function handleBulkDelete() {
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/leads/${id}`)));
      notify(`Deleted ${selectedIds.length} lead(s)`, 'info');
      setSelectedIds([]);
      await loadLeads(null, true);
    } catch {
      notify('Some bulk deletes failed.', 'error');
    }
  }

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        notify('CSV must include a header row and at least one lead.', 'error');
        return;
      }
      const existingEmails = new Set(leads.map((l) => l.email.toLowerCase()));
      const parsed: { name: string; email: string; company: string }[] = [];
      for (const line of lines.slice(1)) {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        if (cols.length >= 3 && cols[1].includes('@') && !existingEmails.has(cols[1].toLowerCase())) {
          parsed.push({ name: cols[0], email: cols[1], company: cols[2] });
        }
      }
      setImportRows(parsed);
    };
    reader.readAsText(file);
  }

  async function runCsvImport() {
    if (!importRows.length) return;
    setImporting(true);
    try {
      await Promise.all(importRows.map((row) => api.post('/leads', row)));
      notify(`Imported ${importRows.length} new lead(s)`);
      setImportOpen(false);
      setImportRows([]);
      await loadLeads(null, true);
    } catch {
      notify('Failed to import some leads.', 'error');
    } finally {
      setImporting(false);
    }
  }

  const loadLeads = useCallback(async (cursor?: string | null, reset = false) => {
    if (reset) setLoading(true);
    try {
      const params: Record<string, string> = { limit: '20' };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (cursor) params.cursor = cursor;
      const { data } = await api.get('/leads', { params });
      setLeads((prev) => (reset ? data.items : [...prev, ...data.items]));
      setNextCursor(data.nextCursor);
    } catch {
      notify('Failed to load leads.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, notify]);

  useEffect(() => {
    const t = setTimeout(() => loadLeads(null, true), 200);
    return () => clearTimeout(t);
  }, [loadLeads]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(lead: Lead) {
    setEditing(lead);
    setForm({ name: lead.name, email: lead.email, company: lead.company, status: lead.status });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/leads/${editing.id}`, form);
        notify(`Updated lead ${form.name}`);
      } else {
        await api.post('/leads', form);
        notify('Lead added to workspace');
      }
      setModalOpen(false);
      await loadLeads(null, true);
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to save lead.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(leadId: string, status: Lead['status']) {
    try {
      await api.patch(`/leads/${leadId}`, { status });
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
      notify(`Lead status updated to ${status}`);
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to update status.', 'error');
    }
  }

  async function handleConvert(e: React.FormEvent) {
    e.preventDefault();
    if (!convertTarget) return;
    setSaving(true);
    try {
      await api.post(`/leads/${convertTarget.id}/convert`, {
        title: convertForm.title || `${convertTarget.company} — ${convertTarget.name}`,
        value: Number(convertForm.value) || 0,
        stage: convertForm.stage === 'QUALIFIED' ? 'PROPOSAL' : convertForm.stage,
      });
      notify(`Converted "${convertTarget.name}" into a Deal!`);
      setConvertTarget(null);
      await loadLeads(null, true);
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to convert lead.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/leads/${deleteTarget.id}`);
      setLeads((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      notify('Lead deleted', 'info');
      setDeleteTarget(null);
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to delete lead.', 'error');
    }
  }

  const newCount = leads.filter((l) => l.status === 'NEW').length;
  const qualifiedCount = leads.filter((l) => l.status === 'QUALIFIED').length;
  const lostCount = leads.filter((l) => l.status === 'LOST').length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UserCheck}
        iconColor="bg-purple-600 text-white"
        title="Leads"
        subtitle="Capture, qualify, and convert prospects directly into pipeline deals."
        actions={
          <>
            <button
              onClick={() => { setImportRows([]); setImportOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium transition"
            >
              <Upload className="w-4 h-4" /> Import CSV
            </button>
            <button
              onClick={() =>
                downloadCsv('crm-leads.csv', leads as unknown as Record<string, unknown>[], [
                  { header: 'Name', accessor: (r) => r.name },
                  { header: 'Email', accessor: (r) => r.email },
                  { header: 'Company', accessor: (r) => r.company },
                  { header: 'Status', accessor: (r) => r.status },
                  { header: 'Owner', accessor: (r) => (r.assignedTo as any)?.fullName || '' },
                ])
              }
              disabled={!leads.length}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Add Lead
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Leads" value={leads.length} icon={UserCheck} iconClassName="bg-purple-50 text-purple-600" />
        <StatCard label="New" value={newCount} icon={Sparkles} iconClassName="bg-sky-50 text-sky-600" />
        <StatCard label="Qualified" value={qualifiedCount} icon={CheckCircle2} iconClassName="bg-emerald-50 text-emerald-600" />
        <StatCard label="Lost" value={lostCount} icon={XCircle} iconClassName="bg-rose-50 text-rose-600" />
      </div>

      {selectedIds.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-indigo-800">{selectedIds.length} lead(s) selected</span>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              defaultValue=""
              onChange={(e) => { if (e.target.value) handleBulkStatus(e.target.value as Lead['status']); }}
              className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-white text-slate-700 font-medium"
            >
              <option value="" disabled>Bulk set status...</option>
              {['NEW', 'CONTACTED', 'QUALIFIED', 'LOST'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            {canDelete && (
              <button onClick={handleBulkDelete} className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold">
                Delete Selected
              </button>
            )}
            <button onClick={() => setSelectedIds([])} className="px-2 py-1 text-slate-600 hover:underline">Clear</button>
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {['ALL', 'NEW', 'CONTACTED', 'QUALIFIED', 'LOST'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === s ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
          <input
            placeholder="Search leads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No leads match your view"
          description="Add a new prospect or clear your filters to see existing leads."
          actionLabel="Add Lead"
          onAction={openCreate}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3 w-8">
                  <input type="checkbox" checked={leads.length > 0 && selectedIds.length === leads.length} onChange={toggleSelectAll} className="rounded border-slate-300" />
                </th>
                <th className="px-3 py-3">Lead</th>
                <th className="px-3 py-3">Company</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Owner</th>
                <th className="px-3 py-3 text-right sticky right-0 bg-slate-50 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50 transition">
                  <td className="px-3 py-3">
                    <input type="checkbox" checked={selectedIds.includes(lead.id)} onChange={() => toggleSelect(lead.id)} className="rounded border-slate-300" />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <AvatarInitials name={lead.name} size="sm" />
                      <span className="font-semibold text-slate-900">{lead.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" /> {lead.company}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline text-xs font-medium">
                      <Mail className="w-3.5 h-3.5" /> {lead.email}
                    </a>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <select
                      value={lead.status}
                      onChange={(e) => handleStatusChange(lead.id, e.target.value as Lead['status'])}
                      className="px-2 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer outline-none"
                    >
                      {['NEW', 'CONTACTED', 'QUALIFIED', 'LOST'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 text-slate-500 text-xs whitespace-nowrap">{lead.assignedTo?.fullName || 'Unassigned'}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">
                    <button
                      onClick={() => {
                        setConvertTarget(lead);
                        setConvertForm({ title: `${lead.company} — ${lead.name}`, value: '15000', stage: 'PROPOSAL' });
                      }}
                      title="Convert to Deal"
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition mr-1"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5" /> Convert
                    </button>
                    <button onClick={() => openEdit(lead)} title="Edit Lead" className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                      <Pencil className="w-4 h-4" />
                    </button>
                    {canDelete && (
                      <button onClick={() => setDeleteTarget(lead)} title="Delete Lead" className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition ml-0.5">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {nextCursor && (
        <button onClick={() => loadLeads(nextCursor, false)} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50">
          Load More Leads
        </button>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Lead' : 'Add Lead'} icon={UserCheck}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Company *</label>
            <input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Lead['status'] })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
              {['NEW', 'CONTACTED', 'QUALIFIED', 'LOST'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Lead'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title="Convert Lead to Deal"
        subtitle={convertTarget ? `From ${convertTarget.name} (${convertTarget.company})` : ''}
        icon={ArrowRightCircle}
      >
        <form onSubmit={handleConvert} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Deal Title *</label>
            <input required value={convertForm.title} onChange={(e) => setConvertForm({ ...convertForm, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Estimated Value ($) *</label>
              <input required type="number" min="0" step="0.01" value={convertForm.value} onChange={(e) => setConvertForm({ ...convertForm, value: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Starting Stage</label>
              <select value={convertForm.stage} onChange={(e) => setConvertForm({ ...convertForm, stage: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                {['LEAD', 'CONTACTED', 'PROPOSAL', 'NEGOTIATION'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setConvertTarget(null)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Converting...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lead"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import Leads from CSV" subtitle="Columns: Name, Email, Company (duplicates auto-skipped)" icon={Upload}>
        <div className="space-y-4">
          <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold hover:file:bg-indigo-100" />
          {importRows.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100 text-xs">
              {importRows.map((r, idx) => (
                <div key={idx} className="px-3 py-2 flex justify-between gap-2">
                  <span className="font-semibold text-slate-800">{r.name}</span>
                  <span className="text-slate-500">{r.email} • {r.company}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700">Cancel</button>
            <button type="button" disabled={!importRows.length || importing} onClick={runCsvImport} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {importing ? 'Importing...' : `Import ${importRows.length} Lead(s)`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
