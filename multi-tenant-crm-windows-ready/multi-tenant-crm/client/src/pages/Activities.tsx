import React, { useCallback, useEffect, useState } from 'react';
import { Activity as ActivityIcon, Clock, Kanban, Mail, MessageSquare, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ActivityTypeBadge, AvatarInitials } from '../components/Badge';

interface ActivityItem {
  id: string;
  type: 'NOTE' | 'CALL' | 'EMAIL' | 'STAGE_CHANGE';
  content: string;
  createdAt: string;
  user: { id: string; fullName: string; role: string };
  deal: { id: string; title: string; value: string | number; stage: string };
}

export function Activities() {
  const { notify } = useToast();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [deals, setDeals] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ActivityItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ActivityItem | null>(null);
  const [form, setForm] = useState({ dealId: '', type: 'NOTE' as 'NOTE' | 'CALL' | 'EMAIL', content: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [actRes, dealsRes] = await Promise.all([
        api.get('/activities', { params: typeFilter !== 'ALL' ? { type: typeFilter } : {} }),
        api.get('/deals'),
      ]);
      setActivities(actRes.data.activities);
      setDeals(dealsRes.data.deals.map((d: any) => ({ id: d.id, title: d.title })));
    } catch {
      notify('Failed to load activities.', 'error');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setForm({ dealId: deals[0]?.id || '', type: 'NOTE', content: '' });
    setModalOpen(true);
  }

  function openEdit(item: ActivityItem) {
    setEditing(item);
    setForm({
      dealId: item.deal.id,
      type: item.type === 'STAGE_CHANGE' ? 'NOTE' : item.type,
      content: item.content,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/activities/${editing.id}`, { type: form.type, content: form.content });
        notify('Activity updated');
      } else {
        await api.post('/activities', form);
        notify('Activity logged');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to save activity.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/activities/${deleteTarget.id}`);
      setActivities((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify('Activity deleted', 'info');
    } catch {
      notify('Failed to delete activity.', 'error');
    }
  }

  const tabs = [
    { id: 'ALL', label: 'All Activity', icon: ActivityIcon },
    { id: 'CALL', label: 'Calls', icon: Phone },
    { id: 'EMAIL', label: 'Emails', icon: Mail },
    { id: 'NOTE', label: 'Notes', icon: MessageSquare },
    { id: 'STAGE_CHANGE', label: 'Stage Moves', icon: Kanban },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ActivityIcon}
        iconColor="bg-violet-600 text-white"
        title="Activity Feed"
        subtitle="Full CRUD audit trail of calls, emails, notes, and pipeline stage changes."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" /> Log Activity
          </button>
        }
      />

      <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center gap-2 flex-wrap">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = typeFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-white rounded-xl border border-slate-200" />)}
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activities recorded"
          description="Log a call, email, or note on any deal to build your workspace timeline."
          actionLabel="Log Activity"
          onAction={openCreate}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {activities.map((item) => (
            <div key={item.id} className="p-5 hover:bg-slate-50 transition flex items-start gap-4">
              <AvatarInitials name={item.user.fullName} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-slate-900">{item.user.fullName}</span>
                    <ActivityTypeBadge type={item.type} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Clock className="w-3 h-3" /> {new Date(item.createdAt).toLocaleString()}
                    </span>
                    {item.type !== 'STAGE_CHANGE' && (
                      <button
                        onClick={() => openEdit(item)}
                        title="Edit Activity"
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => setDeleteTarget(item)}
                      title="Delete Activity"
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 mt-2">{item.content}</p>
                <div className="mt-2.5 flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                    <Kanban className="w-3 h-3" /> {item.deal.title}
                  </span>
                  <span className="text-slate-400">${Number(item.deal.value).toLocaleString()} • {item.deal.stage.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Activity' : 'Log Activity'} icon={ActivityIcon}>
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Deal *</label>
              <select required value={form.dealId} onChange={(e) => setForm({ ...form, dealId: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                <option value="" disabled>Select a deal...</option>
                {deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
            <div className="flex gap-2">
              {(['NOTE', 'CALL', 'EMAIL'] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setForm({ ...form, type: t })}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition ${
                    form.type === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Summary *</label>
            <textarea required rows={3} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Key takeaways, next steps, pricing feedback..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving || (!editing && !deals.length)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Activity'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Activity"
        description="Remove this activity record permanently?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
