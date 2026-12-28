import React, { useEffect, useState } from 'react';
import { Crown, Mail, Pencil, ShieldCheck, Trash2, UserCheck, UserPlus, Users } from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { Modal } from '../components/Modal';
import { AvatarInitials } from '../components/Badge';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Member {
  id: string;
  fullName: string;
  email: string;
  role: 'SUPER_ADMIN' | 'MANAGER' | 'SALES_REP';
  createdAt?: string;
}

export function Team() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'SALES_REP' });
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [editTarget, setEditTarget] = useState<Member | null>(null);
  const [editForm, setEditForm] = useState({ fullName: '', email: '', role: 'SALES_REP' as Member['role'] });
  const [saving, setSaving] = useState(false);

  function openEdit(m: Member) {
    setEditTarget(m);
    setEditForm({ fullName: m.fullName, email: m.email, role: m.role });
  }

  async function handleSaveMember(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/team/${editTarget.id}`, editForm);
      setMembers((prev) => prev.map((m) => (m.id === editTarget.id ? data.member : m)));
      setEditTarget(null);
      notify('Team member updated');
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to update member.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function loadTeam() {
    const { data } = await api.get('/team');
    setMembers(data.members);
  }
  useEffect(() => {
    loadTeam();
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/team/invite', form);
      setForm({ fullName: '', email: '', password: '', role: 'SALES_REP' });
      notify('Team member invited');
      await loadTeam();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to invite member.');
    }
  }

  async function handleRoleChange(memberId: string, role: Member['role']) {
    try {
      await api.patch(`/team/${memberId}/role`, { role });
      setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
      notify('Role updated');
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to update role.', 'error');
    }
  }

  async function confirmRemove() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/team/${deleteTarget.id}`);
      notify(`Removed ${deleteTarget.fullName}`, 'info');
      setDeleteTarget(null);
      await loadTeam();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to remove member.', 'error');
    }
  }

  const adminCount = members.filter((m) => m.role === 'SUPER_ADMIN').length;
  const managerCount = members.filter((m) => m.role === 'MANAGER').length;
  const repCount = members.filter((m) => m.role === 'SALES_REP').length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        iconColor="bg-indigo-600 text-white"
        title="Team Management"
        subtitle="Invite teammates, manage RBAC roles, and control workspace access."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Members" value={members.length} icon={Users} iconClassName="bg-indigo-50 text-indigo-600" />
        <StatCard label="Super Admins" value={adminCount} icon={Crown} iconClassName="bg-purple-50 text-purple-600" />
        <StatCard label="Managers" value={managerCount} icon={ShieldCheck} iconClassName="bg-sky-50 text-sky-600" />
        <StatCard label="Sales Reps" value={repCount} icon={UserCheck} iconClassName="bg-emerald-50 text-emerald-600" />
      </div>

      <form onSubmit={handleInvite} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-indigo-600" /> Invite Team Member
        </div>
        {error && <div className="text-sm text-rose-600 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">{error}</div>}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          <input required type="password" minLength={8} placeholder="Temp Password (8+ chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
            <option value="SALES_REP">SALES_REP</option>
            <option value="MANAGER">MANAGER</option>
          </select>
        </div>
        <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition shadow-sm">
          <UserPlus className="w-4 h-4" /> Invite Member
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
            <tr>
              <th className="p-3.5">Member</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Role</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => {
              const isSelf = m.id === user?.id;
              return (
                <tr key={m.id} className="hover:bg-slate-50 transition">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <AvatarInitials name={m.fullName} />
                      <span className="font-semibold text-slate-900">
                        {m.fullName} {isSelf && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded ml-1">YOU</span>}
                      </span>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 text-xs">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> {m.email}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <select
                      disabled={isSelf}
                      value={m.role}
                      onChange={(e) => handleRoleChange(m.id, e.target.value as Member['role'])}
                      className="px-2.5 py-1 rounded-full text-xs font-semibold border border-slate-200 bg-white disabled:opacity-60 cursor-pointer"
                    >
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="SALES_REP">SALES_REP</option>
                    </select>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEdit(m)}
                      title="Edit Member"
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {!isSelf && (
                      <button
                        onClick={() => setDeleteTarget(m)}
                        title="Remove Member"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition ml-1"
                      >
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

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Team Member" icon={Pencil}>
        <form onSubmit={handleSaveMember} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
            <input required value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Work Email *</label>
            <input required type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
            <select
              disabled={editTarget?.id === user?.id}
              value={editForm.role}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Member['role'] })}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white disabled:opacity-60"
            >
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="MANAGER">MANAGER</option>
              <option value="SALES_REP">SALES_REP</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Team Member"
        description={`Remove "${deleteTarget?.fullName}" from ${user?.organizationName}? They will lose access immediately.`}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
