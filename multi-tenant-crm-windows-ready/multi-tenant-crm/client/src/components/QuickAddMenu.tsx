import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CheckSquare, ChevronDown, Contact2, Kanban, Plus, UserCheck } from 'lucide-react';
import { api } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';

type EntityType = 'lead' | 'deal' | 'company' | 'contact' | 'task';

const OPTIONS: { id: EntityType; label: string; icon: typeof Plus; color: string; route: string }[] = [
  { id: 'lead', label: 'New Lead', icon: UserCheck, color: 'text-purple-600 bg-purple-50', route: '/leads' },
  { id: 'deal', label: 'New Deal', icon: Kanban, color: 'text-indigo-600 bg-indigo-50', route: '/pipeline' },
  { id: 'company', label: 'New Company', icon: Building2, color: 'text-blue-600 bg-blue-50', route: '/companies' },
  { id: 'contact', label: 'New Contact', icon: Contact2, color: 'text-emerald-600 bg-emerald-50', route: '/contacts' },
  { id: 'task', label: 'New Task', icon: CheckSquare, color: 'text-amber-600 bg-amber-50', route: '/tasks' },
];

export function QuickAddMenu() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeEntity, setActiveEntity] = useState<EntityType | null>(null);
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const [leadForm, setLeadForm] = useState({ name: '', email: '', company: '' });
  const [dealForm, setDealForm] = useState({ title: '', value: '', stage: 'LEAD' });
  const [companyForm, setCompanyForm] = useState({ name: '', industry: 'Technology', city: '' });
  const [contactForm, setContactForm] = useState({ firstName: '', lastName: '', email: '', jobTitle: '' });
  const [taskForm, setTaskForm] = useState({ title: '', priority: 'MEDIUM', dueDate: '' });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEntity) return;
    setSaving(true);
    try {
      const meta = OPTIONS.find((o) => o.id === activeEntity)!;
      if (activeEntity === 'lead') {
        await api.post('/leads', leadForm);
        setLeadForm({ name: '', email: '', company: '' });
      } else if (activeEntity === 'deal') {
        await api.post('/deals', { ...dealForm, value: Number(dealForm.value) || 0 });
        setDealForm({ title: '', value: '', stage: 'LEAD' });
      } else if (activeEntity === 'company') {
        await api.post('/companies', companyForm);
        setCompanyForm({ name: '', industry: 'Technology', city: '' });
      } else if (activeEntity === 'contact') {
        await api.post('/contacts', contactForm);
        setContactForm({ firstName: '', lastName: '', email: '', jobTitle: '' });
      } else if (activeEntity === 'task') {
        await api.post('/tasks', { ...taskForm, dueDate: taskForm.dueDate || null });
        setTaskForm({ title: '', priority: 'MEDIUM', dueDate: '' });
      }
      notify(`${meta.label} created successfully`);
      setActiveEntity(null);
      navigate(meta.route);
    } catch (err: any) {
      notify(err.response?.data?.error || 'Failed to create record.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const activeMeta = OPTIONS.find((o) => o.id === activeEntity);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setMenuOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-black text-xs font-semibold transition"
      >
        <Plus className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Quick Add</span>
        <ChevronDown className="w-3.5 h-3.5 opacity-80" />
      </button>

      {menuOpen && (
        <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 z-50">
          {OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                onClick={() => {
                  setMenuOpen(false);
                  setActiveEntity(opt.id);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm text-slate-700 dark:text-slate-200 transition"
              >
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${opt.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium text-xs">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(activeEntity)}
        onClose={() => setActiveEntity(null)}
        title={activeMeta?.label || 'Quick Add'}
        subtitle="Create a record from anywhere in your workspace"
        icon={activeMeta?.icon}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {activeEntity === 'lead' && (
            <>
              <input required placeholder="Full Name *" value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input required type="email" placeholder="Work Email *" value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input required placeholder="Company *" value={leadForm.company} onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </>
          )}

          {activeEntity === 'deal' && (
            <>
              <input required placeholder="Deal Title *" value={dealForm.title} onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input required type="number" min="0" step="0.01" placeholder="Value ($) *" value={dealForm.value} onChange={(e) => setDealForm({ ...dealForm, value: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <select value={dealForm.stage} onChange={(e) => setDealForm({ ...dealForm, stage: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                {['LEAD', 'CONTACTED', 'PROPOSAL', 'NEGOTIATION', 'CLOSED_WON'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </>
          )}

          {activeEntity === 'company' && (
            <>
              <input required placeholder="Company Name *" value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input required placeholder="Industry *" value={companyForm.industry} onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input placeholder="City / Location" value={companyForm.city} onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </>
          )}

          {activeEntity === 'contact' && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <input required placeholder="First Name *" value={contactForm.firstName} onChange={(e) => setContactForm({ ...contactForm, firstName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                <input required placeholder="Last Name *" value={contactForm.lastName} onChange={(e) => setContactForm({ ...contactForm, lastName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <input required type="email" placeholder="Email *" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input placeholder="Job Title" value={contactForm.jobTitle} onChange={(e) => setContactForm({ ...contactForm, jobTitle: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </>
          )}

          {activeEntity === 'task' && (
            <>
              <input required placeholder="Task Title *" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <div className="grid grid-cols-2 gap-2.5">
                <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                  {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveEntity(null)} className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
