import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  DollarSign,
  Download,
  Globe,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { downloadCsv } from '../utils/csv';

interface Company {
  id: string;
  name: string;
  industry: string;
  website?: string | null;
  size?: string | null;
  annualRevenue?: string | number | null;
  phone?: string | null;
  city?: string | null;
  _count?: { contacts: number };
}

const INDUSTRIES = [
  'Technology',
  'Cloud Infrastructure',
  'Financial Services',
  'Logistics',
  'Healthcare',
  'Retail',
  'Manufacturing',
  'Education',
  'Media',
];

const EMPTY_FORM = {
  name: '',
  industry: 'Technology',
  website: '',
  size: '50-100',
  annualRevenue: '',
  phone: '',
  city: '',
};

export function Companies() {
  const { user } = useAuth();
  const { notify } = useToast();
  const canDelete = user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const [drawerCompany, setDrawerCompany] = useState<Company | null>(null);
  const [drawerContacts, setDrawerContacts] = useState<{ id: string; firstName: string; lastName: string; email: string; jobTitle?: string | null }[]>([]);

  async function openCompanyDrawer(c: Company) {
    setDrawerCompany(c);
    try {
      const { data } = await api.get('/contacts', { params: { companyId: c.id } });
      setDrawerContacts(data.contacts || []);
    } catch {
      setDrawerContacts([]);
    }
  }

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (industryFilter !== 'ALL') params.industry = industryFilter;
      const { data } = await api.get('/companies', { params });
      setCompanies(data.companies);
    } catch {
      notify('Failed to load companies.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, industryFilter, notify]);

  useEffect(() => {
    const t = setTimeout(loadCompanies, 200);
    return () => clearTimeout(t);
  }, [loadCompanies]);

  const stats = useMemo(() => {
    const totalRevenue = companies.reduce((sum, c) => sum + Number(c.annualRevenue || 0), 0);
    const totalContacts = companies.reduce((sum, c) => sum + (c._count?.contacts || 0), 0);
    const uniqueIndustries = new Set(companies.map((c) => c.industry)).size;
    return { totalRevenue, totalContacts, uniqueIndustries };
  }, [companies]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(c: Company) {
    setEditing(c);
    setForm({
      name: c.name,
      industry: c.industry,
      website: c.website || '',
      size: c.size || '',
      annualRevenue: c.annualRevenue != null ? String(c.annualRevenue) : '',
      phone: c.phone || '',
      city: c.city || '',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        annualRevenue: form.annualRevenue ? Number(form.annualRevenue) : null,
      };
      if (editing) {
        await api.patch(`/companies/${editing.id}`, payload);
        notify(`Updated ${form.name}`);
      } else {
        await api.post('/companies', payload);
        notify(`Created ${form.name}`);
      }
      setModalOpen(false);
      await loadCompanies();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to save company.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/companies/${deleteTarget.id}`);
      notify(`Deleted ${deleteTarget.name}`, 'info');
      setDeleteTarget(null);
      await loadCompanies();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to delete company.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Building2}
        iconColor="bg-blue-600 text-white"
        title="Companies"
        subtitle="Manage B2B accounts, industries, revenue potential, and linked contacts."
        actions={
          <>
            <button
              onClick={() =>
                downloadCsv('crm-companies.csv', companies as unknown as Record<string, unknown>[], [
                  { header: 'Name', accessor: (r) => r.name },
                  { header: 'Industry', accessor: (r) => r.industry },
                  { header: 'Size', accessor: (r) => r.size || '' },
                  { header: 'Annual Revenue', accessor: (r) => r.annualRevenue || '' },
                  { header: 'City', accessor: (r) => r.city || '' },
                  { header: 'Phone', accessor: (r) => r.phone || '' },
                  { header: 'Website', accessor: (r) => r.website || '' },
                ])
              }
              disabled={!companies.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Add Company
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Accounts" value={companies.length} icon={Building2} iconClassName="bg-blue-50 text-blue-600" />
        <StatCard
          label="Revenue"
          value={`$${(stats.totalRevenue / 1_000_000).toFixed(1)}M`}
          icon={DollarSign}
          iconClassName="bg-emerald-50 text-emerald-600"
          subtitle="Annual account value"
        />
        <StatCard label="Contacts" value={stats.totalContacts} icon={Users} iconClassName="bg-purple-50 text-purple-600" />
        <StatCard label="Industries" value={stats.uniqueIndustries} icon={Briefcase} iconClassName="bg-amber-50 text-amber-600" />
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              placeholder="Search companies, city, industry..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="ALL">All Industries</option>
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md transition ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            title="Card View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-md transition ${viewMode === 'table' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description="Create your first B2B account to organize contacts, revenue, and industry data."
          actionLabel="Add Company"
          onAction={openCreate}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((c) => (
            <div
              key={c.id}
              onClick={() => openCompanyDrawer(c)}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-indigo-300 transition flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-900 leading-snug">{c.name}</h3>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                      <Briefcase className="w-3 h-3 shrink-0" /> {c.industry}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {c.city && (
                    <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {c.city}</div>
                  )}
                  {c.phone && (
                    <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {c.phone}</div>
                  )}
                  {c.website && (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-2 text-indigo-600 hover:underline truncate"
                    >
                      <Globe className="w-3.5 h-3.5 shrink-0" /> {c.website}
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {c.annualRevenue ? `$${Number(c.annualRevenue).toLocaleString()}/yr` : 'Revenue N/A'}
                </span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <span className="inline-flex items-center gap-1 text-slate-500 font-medium mr-1">
                    <Users className="w-3.5 h-3.5" /> {c._count?.contacts ?? 0}
                  </span>
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition" title="Edit">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {canDelete && (
                    <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3">Company</th>
                <th className="px-3 py-3">Industry</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Size</th>
                <th className="px-3 py-3">Revenue</th>
                <th className="px-3 py-3">Contacts</th>
                <th className="px-3 py-3 text-right sticky right-0 bg-slate-50 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {companies.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition cursor-pointer" onClick={() => openCompanyDrawer(c)}>
                  <td className="px-3 py-3 font-semibold text-slate-900 whitespace-nowrap">{c.name}</td>
                  <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{c.industry}</td>
                  <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{c.city || '—'}</td>
                  <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{c.size || '—'}</td>
                  <td className="px-3 py-3 font-medium text-emerald-700 whitespace-nowrap">
                    {c.annualRevenue ? `$${Number(c.annualRevenue).toLocaleString()}` : '—'}
                  </td>
                  <td className="px-3 py-3 text-slate-600">{c._count?.contacts ?? 0}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEdit(c)} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                      <Pencil className="w-4 h-4" />
                    </button>
                    {canDelete && (
                      <button onClick={() => setDeleteTarget(c)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition ml-1">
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Company' : 'Add Company'}
        subtitle="Tenant-scoped B2B account details"
        icon={Building2}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Acme Innovations" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Industry *</label>
              <select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Company Size</label>
              <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                {['1-10', '11-50', '50-100', '100-250', '250-500', '500+'].map((sz) => <option key={sz} value={sz}>{sz} employees</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Annual Revenue ($)</label>
              <input type="number" min="0" value={form.annualRevenue} onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="5000000" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">City / Location</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="San Francisco, CA" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="+1-415-555-0100" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Website</label>
              <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="https://example.com" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Company'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Company"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Linked contacts will remain but lose their company association.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      {/* Company 360° Slide-Over Drawer */}
      {drawerCompany && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex justify-end" onClick={() => setDrawerCompany(null)}>
          <div className="bg-white dark:bg-slate-900 w-full max-w-md h-full p-6 shadow-2xl border-l border-slate-200 dark:border-slate-700 flex flex-col overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{drawerCompany.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{drawerCompany.industry} • {drawerCompany.size || 'Size N/A'}</p>
              </div>
              <button onClick={() => setDrawerCompany(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-2 text-xs text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <div className="flex justify-between"><span className="text-slate-400">Annual Revenue</span><span className="font-bold text-emerald-600">{drawerCompany.annualRevenue ? `$${Number(drawerCompany.annualRevenue).toLocaleString()}` : 'N/A'}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">City</span><span>{drawerCompany.city || '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Phone</span><span>{drawerCompany.phone || '—'}</span></div>
              {drawerCompany.website && (
                <div className="flex justify-between"><span className="text-slate-400">Website</span><a href={drawerCompany.website} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">{drawerCompany.website}</a></div>
              )}
            </div>

            <div className="py-4 flex-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Linked Contacts ({drawerContacts.length})
              </h3>
              {drawerContacts.length === 0 ? (
                <p className="text-xs text-slate-400">No contacts linked to this company yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {drawerContacts.map((ct) => (
                    <div key={ct.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{ct.firstName} {ct.lastName}</div>
                      <div className="text-xs text-slate-500">{ct.jobTitle || 'Stakeholder'}</div>
                      <a href={`mailto:${ct.email}`} className="text-xs text-indigo-600 hover:underline mt-1 block">{ct.email}</a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <button
                onClick={() => {
                  const target = drawerCompany;
                  setDrawerCompany(null);
                  openEdit(target);
                }}
                className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
              >
                Edit Account
              </button>
              {canDelete && (
                <button
                  onClick={() => {
                    const target = drawerCompany;
                    setDrawerCompany(null);
                    setDeleteTarget(target);
                  }}
                  className="px-4 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
