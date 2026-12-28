import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Contact2, Download, Mail, Pencil, Phone, Plus, Search, Star, Trash2, Users } from 'lucide-react';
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

interface CompanyOption {
  id: string;
  name: string;
}

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  jobTitle?: string | null;
  isPrimary: boolean;
  notes?: string | null;
  companyId?: string | null;
  company?: { id: string; name: string; industry: string } | null;
}

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  jobTitle: '',
  companyId: '',
  isPrimary: false,
  notes: '',
};

export function Contacts() {
  const { user } = useAuth();
  const { notify } = useToast();
  const canDelete = user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (companyFilter) params.companyId = companyFilter;
      const [contactsRes, companiesRes] = await Promise.all([
        api.get('/contacts', { params }),
        api.get('/companies'),
      ]);
      setContacts(contactsRes.data.contacts);
      setCompanies(companiesRes.data.companies.map((c: any) => ({ id: c.id, name: c.name })));
    } catch {
      notify('Failed to load contacts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, companyFilter, notify]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(c: Contact) {
    setEditing(c);
    setForm({
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      phone: c.phone || '',
      jobTitle: c.jobTitle || '',
      companyId: c.companyId || '',
      isPrimary: c.isPrimary,
      notes: c.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/contacts/${editing.id}`, form);
        notify(`Updated ${form.firstName} ${form.lastName}`);
      } else {
        await api.post('/contacts', form);
        notify(`Added ${form.firstName} ${form.lastName}`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to save contact.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/contacts/${deleteTarget.id}`);
      notify('Contact removed', 'info');
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to delete contact.', 'error');
    }
  }

  const primaryCount = contacts.filter((c) => c.isPrimary).length;
  const linkedCount = contacts.filter((c) => c.company).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Contact2}
        iconColor="bg-emerald-600 text-white"
        title="Contacts"
        subtitle="Your directory of decision-makers, champions, and account stakeholders."
        actions={
          <>
            <button
              onClick={() =>
                downloadCsv('crm-contacts.csv', contacts as unknown as Record<string, unknown>[], [
                  { header: 'First Name', accessor: (r) => r.firstName },
                  { header: 'Last Name', accessor: (r) => r.lastName },
                  { header: 'Email', accessor: (r) => r.email },
                  { header: 'Phone', accessor: (r) => r.phone || '' },
                  { header: 'Job Title', accessor: (r) => r.jobTitle || '' },
                  { header: 'Company', accessor: (r) => (r.company as any)?.name || '' },
                  { header: 'Primary', accessor: (r) => (r.isPrimary ? 'Yes' : 'No') },
                ])
              }
              disabled={!contacts.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Contacts" value={contacts.length} icon={Users} iconClassName="bg-emerald-50 text-emerald-600" />
        <StatCard label="Primary Champions" value={primaryCount} icon={Star} iconClassName="bg-amber-50 text-amber-600" />
        <StatCard label="Linked to Accounts" value={linkedCount} icon={Building2} iconClassName="bg-blue-50 text-blue-600" />
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            placeholder="Search name, email, job title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <select
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
        >
          <option value="">All Companies</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={Contact2}
          title="No contacts yet"
          description="Add your first stakeholder contact and link them to a company account."
          actionLabel="Add Contact"
          onAction={openCreate}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">Company</th>
                <th className="px-3 py-3">Email & Phone</th>
                <th className="px-3 py-3">Job Title</th>
                <th className="px-3 py-3 text-right sticky right-0 bg-slate-50 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contacts.map((c) => {
                const fullName = `${c.firstName} ${c.lastName}`;
                return (
                  <tr key={c.id} className="hover:bg-slate-50 transition group">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <AvatarInitials name={fullName} />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                            {fullName}
                            {c.isPrimary && (
                              <span title="Primary Contact" className="text-amber-500">
                                <Star className="w-3.5 h-3.5 fill-amber-400" />
                              </span>
                            )}
                          </div>
                          {c.notes && <div className="text-xs text-slate-400 truncate max-w-[180px]">{c.notes}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {c.company ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                          <Building2 className="w-3 h-3" /> {c.company.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">Unlinked</span>
                      )}
                    </td>
                    <td className="px-3 py-3 space-y-1 whitespace-nowrap">
                      <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 text-indigo-600 hover:underline text-xs font-medium">
                        <Mail className="w-3.5 h-3.5" /> {c.email}
                      </a>
                      {c.phone && (
                        <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-xs">
                          <Phone className="w-3.5 h-3.5" /> {c.phone}
                        </a>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600 text-xs whitespace-nowrap">{c.jobTitle || '—'}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">
                      <button onClick={() => openEdit(c)} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {canDelete && (
                        <button onClick={() => setDeleteTarget(c)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition ml-1" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Contact' : 'Add Contact'} icon={Contact2}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">First Name *</label>
              <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Last Name *</label>
              <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="+1-..." />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Job Title</label>
              <input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="VP of Sales" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Company</label>
              <select value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                <option value="">No company linked</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.isPrimary} onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })} className="rounded border-slate-300 text-indigo-600" />
                <Star className="w-4 h-4 text-amber-500" /> Mark as Primary Contact
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Preferences, background, or context..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Contact'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact"
        description={`Remove "${deleteTarget?.firstName} ${deleteTarget?.lastName}" from your workspace directory?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
