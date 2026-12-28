import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Kanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { api } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PriorityBadge, TaskStatusBadge } from '../components/Badge';

interface Task {
  id: string;
  title: string;
  description?: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  dueDate?: string | null;
  dealId?: string | null;
  leadId?: string | null;
  assignedTo?: { id: string; fullName: string } | null;
  deal?: { id: string; title: string; stage: string } | null;
  lead?: { id: string; name: string; company: string } | null;
}

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'MEDIUM' as Task['priority'],
  status: 'TODO' as Task['status'],
  dueDate: '',
  dealId: '',
};

export function Tasks() {
  const { notify } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [deals, setDeals] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (priorityFilter !== 'ALL') params.priority = priorityFilter;
      if (search.trim()) params.search = search.trim();
      const [tasksRes, dealsRes] = await Promise.all([
        api.get('/tasks', { params }),
        api.get('/deals'),
      ]);
      setTasks(tasksRes.data.tasks);
      setDeals(dealsRes.data.deals.map((d: any) => ({ id: d.id, title: d.title })));
    } catch {
      notify('Failed to load tasks.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search, notify]);

  useEffect(() => {
    const t = setTimeout(loadTasks, 180);
    return () => clearTimeout(t);
  }, [loadTasks]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(t: Task) {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description || '',
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate ? t.dueDate.slice(0, 10) : '',
      dealId: t.dealId || '',
    });
    setModalOpen(true);
  }

  async function toggleComplete(t: Task) {
    const nextStatus = t.status === 'DONE' ? 'TODO' : 'DONE';
    setTasks((prev) => prev.map((item) => (item.id === t.id ? { ...item, status: nextStatus } : item)));
    try {
      await api.patch(`/tasks/${t.id}`, { status: nextStatus });
      notify(nextStatus === 'DONE' ? 'Task completed!' : 'Task reopened');
    } catch {
      notify('Failed to update task.', 'error');
      await loadTasks();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || null,
        dealId: form.dealId || null,
      };
      if (editing) {
        await api.patch(`/tasks/${editing.id}`, payload);
        notify('Task updated');
      } else {
        await api.post('/tasks', payload);
        notify('Task created');
      }
      setModalOpen(false);
      await loadTasks();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to save task.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tasks/${deleteTarget.id}`);
      notify('Task deleted', 'info');
      setDeleteTarget(null);
      await loadTasks();
    } catch {
      notify('Failed to delete task.', 'error');
    }
  }

  const now = new Date();
  const isOverdue = (t: Task) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate) < now;
  const openCount = tasks.filter((t) => t.status !== 'DONE').length;
  const doneCount = tasks.filter((t) => t.status === 'DONE').length;
  const overdueCount = tasks.filter(isOverdue).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CheckSquare}
        iconColor="bg-amber-500 text-white"
        title="Tasks & Follow-Ups"
        subtitle="Stay ahead of deal deadlines, customer calls, and proposals."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> New Task
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Tasks" value={tasks.length} icon={CheckSquare} iconClassName="bg-slate-100 text-slate-600" />
        <StatCard label="Open Tasks" value={openCount} icon={Clock} iconClassName="bg-indigo-50 text-indigo-600" />
        <StatCard label="Completed" value={doneCount} icon={CheckCircle2} iconClassName="bg-emerald-50 text-emerald-600" />
        <StatCard label="Overdue" value={overdueCount} icon={AlertCircle} iconClassName="bg-rose-50 text-rose-600" />
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'TODO', label: 'To Do' },
            { id: 'IN_PROGRESS', label: 'In Progress' },
            { id: 'DONE', label: 'Done' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === tab.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
            <input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white outline-none"
          >
            <option value="ALL">All Priorities</option>
            {['URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-white rounded-xl border border-slate-200" />)}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="All caught up!"
          description="Create a follow-up task to track calls, demos, and contract deadlines."
          actionLabel="New Task"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const overdue = isOverdue(task);
            return (
              <div
                key={task.id}
                className={`bg-white p-4 rounded-xl border shadow-sm hover:shadow-md transition flex items-start justify-between gap-4 ${
                  overdue ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button onClick={() => toggleComplete(task)} className="mt-0.5 text-slate-400 hover:text-emerald-600 transition shrink-0">
                    {task.status === 'DONE' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className={`font-semibold text-sm ${task.status === 'DONE' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {task.title}
                    </div>
                    {task.description && <p className="text-xs text-slate-500 mt-0.5">{task.description}</p>}
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <PriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                      {task.dueDate && (
                        <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${overdue ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                          <Calendar className="w-3 h-3" /> {new Date(task.dueDate).toLocaleDateString()}
                          {overdue && ' (Overdue)'}
                        </span>
                      )}
                      {task.deal && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                          <Kanban className="w-3 h-3" /> {task.deal.title}
                        </span>
                      )}
                      {task.lead && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                          <UserCheck className="w-3 h-3" /> {task.lead.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEdit(task)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteTarget(task)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'New Task'} icon={CheckSquare}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Task Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Send follow-up proposal" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Task['priority'] })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Task['status'] })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Link to Deal (optional)</label>
            <select value={form.dealId} onChange={(e) => setForm({ ...form, dealId: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
              <option value="">No linked deal</option>
              {deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Task"
        description={`Delete task "${deleteTarget?.title}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
