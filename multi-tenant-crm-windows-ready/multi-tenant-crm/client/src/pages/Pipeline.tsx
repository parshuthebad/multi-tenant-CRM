import React, { useEffect, useMemo, useState } from 'react';
import { DndContext, DragEndEvent, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import {
  FileText,
  Handshake,
  Kanban,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ActivityTypeBadge, AvatarInitials } from '../components/Badge';

const STAGES = ['LEAD', 'CONTACTED', 'PROPOSAL', 'NEGOTIATION', 'CLOSED_WON'] as const;
type Stage = (typeof STAGES)[number];

const STAGE_META: Record<Stage, { label: string; icon: typeof Sparkles; accent: string; badge: string }> = {
  LEAD: { label: 'Lead', icon: Sparkles, accent: 'border-t-sky-500', badge: 'bg-sky-50 text-sky-700' },
  CONTACTED: { label: 'Contacted', icon: Phone, accent: 'border-t-amber-500', badge: 'bg-amber-50 text-amber-700' },
  PROPOSAL: { label: 'Proposal', icon: FileText, accent: 'border-t-indigo-500', badge: 'bg-indigo-50 text-indigo-700' },
  NEGOTIATION: { label: 'Negotiation', icon: Handshake, accent: 'border-t-purple-500', badge: 'bg-purple-50 text-purple-700' },
  CLOSED_WON: { label: 'Closed Won', icon: Trophy, accent: 'border-t-emerald-500', badge: 'bg-emerald-50 text-emerald-700' },
};

interface Activity {
  id: string;
  type: 'NOTE' | 'CALL' | 'EMAIL' | 'STAGE_CHANGE';
  content: string;
  createdAt: string;
  user: { fullName: string };
}

interface Deal {
  id: string;
  title: string;
  value: string | number;
  stage: Stage;
  position: number;
  leadId?: string | null;
  owner: { fullName: string };
  lead?: { id: string; name: string; company: string } | null;
  activities: Activity[];
}

export function Pipeline() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [dealForm, setDealForm] = useState({ title: '', value: '', stage: 'LEAD' as Stage });
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState<'NOTE' | 'CALL' | 'EMAIL'>('NOTE');
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  async function fetchDeals() {
    const { data } = await api.get('/deals');
    setDeals(data.deals);
    if (selectedDeal) {
      const updated = data.deals.find((d: Deal) => d.id === selectedDeal.id);
      if (updated) setSelectedDeal(updated);
    }
  }

  useEffect(() => {
    fetchDeals();
  }, []);

  const filteredDeals = useMemo(() => {
    if (!search.trim()) return deals;
    const q = search.toLowerCase();
    return deals.filter(
      (d) => d.title.toLowerCase().includes(q) || d.owner.fullName.toLowerCase().includes(q) || d.lead?.company?.toLowerCase().includes(q)
    );
  }, [deals, search]);

  const totalPipelineValue = filteredDeals.reduce((sum, d) => sum + Number(d.value), 0);

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const dealId = String(active.id);
    const targetStage = String(over.id) as Stage;
    const draggedDeal = deals.find((d) => d.id === dealId);
    if (!draggedDeal || draggedDeal.stage === targetStage) return;

    const previousDeals = [...deals];
    setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, stage: targetStage } : d)));
    try {
      await api.patch(`/deals/${dealId}/stage`, { stage: targetStage, position: 0 });
      notify(`Moved "${draggedDeal.title}" to ${STAGE_META[targetStage].label}`);
      await fetchDeals();
    } catch {
      setDeals(previousDeals);
      notify('Failed to move deal. Reverted.', 'error');
    }
  }

  function openCreate() {
    setEditingDeal(null);
    setDealForm({ title: '', value: '', stage: 'LEAD' });
    setShowModal(true);
  }

  function openEdit(deal: Deal) {
    setEditingDeal(deal);
    setDealForm({ title: deal.title, value: String(deal.value), stage: deal.stage });
    setShowModal(true);
  }

  async function handleSaveDeal(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingDeal) {
        await api.patch(`/deals/${editingDeal.id}`, {
          title: dealForm.title,
          value: Number(dealForm.value),
          stage: dealForm.stage,
        });
        notify('Deal updated');
      } else {
        await api.post('/deals', {
          title: dealForm.title,
          value: Number(dealForm.value),
          stage: dealForm.stage,
        });
        notify('Deal created successfully');
      }
      setShowModal(false);
      await fetchDeals();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to save deal.', 'error');
    }
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDeal || !noteContent.trim()) return;
    try {
      await api.post(`/deals/${selectedDeal.id}/activities`, { type: noteType, content: noteContent });
      setNoteContent('');
      notify('Activity logged');
      await fetchDeals();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to log activity.', 'error');
    }
  }

  async function handleDeleteActivity(activityId: string) {
    try {
      await api.delete(`/activities/${activityId}`);
      notify('Activity deleted', 'info');
      await fetchDeals();
    } catch {
      notify('Failed to delete activity.', 'error');
    }
  }

  async function confirmDeleteDeal() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/deals/${deleteTarget.id}`);
      setSelectedDeal(null);
      setDeleteTarget(null);
      notify('Deal deleted', 'info');
      await fetchDeals();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to delete deal.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Kanban}
        iconColor="bg-indigo-600 text-white"
        title="Sales Pipeline"
        subtitle={`${filteredDeals.length} deals • $${totalPipelineValue.toLocaleString()} total value`}
        actions={
          <>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                placeholder="Filter deals..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> New Deal
            </button>
          </>
        }
      />

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div className="grid grid-cols-5 gap-3 min-w-[980px] items-start">
            {STAGES.map((stage) => {
              const stageDeals = filteredDeals.filter((d) => d.stage === stage);
              const total = stageDeals.reduce((sum, d) => sum + Number(d.value), 0);
              return (
                <KanbanColumn key={stage} stage={stage} total={total} count={stageDeals.length}>
                  {stageDeals.map((deal) => (
                    <KanbanCard key={deal.id} deal={deal} onClick={() => setSelectedDeal(deal)} />
                  ))}
                </KanbanColumn>
              );
            })}
          </div>
        </div>
      </DndContext>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editingDeal ? 'Edit Deal' : 'Create Deal'} icon={Kanban}>
        <form onSubmit={handleSaveDeal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Deal Title *</label>
            <input type="text" required placeholder="Enterprise Annual License" value={dealForm.title} onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Value ($) *</label>
              <input type="number" required min="0" step="0.01" placeholder="25000" value={dealForm.value} onChange={(e) => setDealForm({ ...dealForm, value: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Stage</label>
              <select value={dealForm.stage} onChange={(e) => setDealForm({ ...dealForm, stage: e.target.value as Stage })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                {STAGES.map((s) => <option key={s} value={s}>{STAGE_META[s].label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
              {editingDeal ? 'Save Changes' : 'Add to Pipeline'}
            </button>
          </div>
        </form>
      </Modal>

      {selectedDeal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex justify-end z-50" onClick={() => setSelectedDeal(null)}>
          <div className="bg-white w-full max-w-md h-full p-6 shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start border-b border-slate-200 pb-4 gap-2">
              <div className="min-w-0">
                <h2 className="font-bold text-lg text-slate-900 truncate">{selectedDeal.title}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-sm text-indigo-600 font-bold">${Number(selectedDeal.value).toLocaleString()}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${STAGE_META[selectedDeal.stage].badge}`}>
                    {STAGE_META[selectedDeal.stage].label}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => openEdit(selectedDeal)} title="Edit Deal" className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition">
                  <Pencil className="w-4 h-4" />
                </button>
                {user?.role === 'SUPER_ADMIN' && (
                  <button onClick={() => setDeleteTarget(selectedDeal)} title="Delete Deal" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => setSelectedDeal(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleAddActivity} className="py-4 border-b border-slate-200 space-y-2.5">
              <div className="flex gap-2">
                {([
                  { id: 'NOTE', icon: MessageSquare },
                  { id: 'CALL', icon: Phone },
                  { id: 'EMAIL', icon: Mail },
                ] as const).map(({ id, icon: Icon }) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setNoteType(id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      noteType === id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3" /> {id}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                placeholder="Log a call, email, or note..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button type="submit" className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition">
                Log Activity
              </button>
            </form>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {selectedDeal.activities.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No activities logged for this deal yet.</p>
              ) : (
                selectedDeal.activities.map((act) => (
                  <div key={act.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                    <div className="flex justify-between items-center text-xs mb-1.5 gap-2">
                      <ActivityTypeBadge type={act.type} />
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500 font-medium">{act.user.fullName}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteActivity(act.id)}
                          title="Delete Activity"
                          className="p-0.5 text-slate-400 hover:text-rose-600 rounded transition"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-700 text-xs leading-relaxed">{act.content}</p>
                    <div className="text-[10px] text-slate-400 mt-1.5">{new Date(act.createdAt).toLocaleString()}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Deal"
        description={`Delete "${deleteTarget?.title}" permanently? This will also remove its activity logs.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteDeal}
      />
    </div>
  );
}

function KanbanColumn({ stage, total, count, children }: { stage: Stage; total: number; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const meta = STAGE_META[stage];
  const Icon = meta.icon;
  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl p-3 min-h-[460px] border border-t-4 ${meta.accent} transition ${
        isOver ? 'bg-indigo-50 border-indigo-300 shadow-inner' : 'bg-slate-100/80 border-slate-200'
      }`}
    >
      <div className="flex justify-between items-center mb-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 tracking-wide">
          <Icon className="w-3.5 h-3.5 text-slate-500" /> {meta.label}
        </span>
        <span className="text-[11px] bg-white px-2 py-0.5 rounded-full text-slate-600 font-bold border border-slate-200">{count}</span>
      </div>
      <div className="text-xs font-bold text-indigo-600 mb-3">${total.toLocaleString()}</div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function KanbanCard({ deal, onClick }: { deal: Deal; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: deal.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={`bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm cursor-grab active:cursor-grabbing hover:border-indigo-300 hover:shadow-md transition ${
        isDragging ? 'opacity-60 shadow-xl ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="font-semibold text-sm text-slate-900 leading-snug">{deal.title}</div>
      <div className="text-sm font-bold text-indigo-600 mt-1.5">${Number(deal.value).toLocaleString()}</div>
      <div className="flex items-center justify-between text-xs text-slate-400 mt-3 pt-2 border-t border-slate-100">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <AvatarInitials name={deal.owner.fullName} size="sm" />
          <span className="truncate text-slate-500 text-[11px]">{deal.owner.fullName}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-slate-400 shrink-0">
          <MessageSquare className="w-3 h-3" /> {deal.activities.length}
        </span>
      </div>
    </div>
  );
}
