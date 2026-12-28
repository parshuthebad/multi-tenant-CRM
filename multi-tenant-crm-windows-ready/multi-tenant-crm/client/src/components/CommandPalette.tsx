import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BrainCircuit,
  Building2,
  CheckSquare,
  Contact2,
  CreditCard,
  Kanban,
  LayoutDashboard,
  Search,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';

interface SearchResults {
  leads: { id: string; name: string; company: string; status: string }[];
  deals: { id: string; title: string; value: string | number; stage: string }[];
  companies: { id: string; name: string; industry: string }[];
  contacts: { id: string; firstName: string; lastName: string; email: string; jobTitle?: string }[];
  tasks: { id: string; title: string; priority: string; status: string }[];
}

const EMPTY_RESULTS: SearchResults = { leads: [], deals: [], companies: [], contacts: [], tasks: [] };

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (query.trim().length < 2) {
      setResults(EMPTY_RESULTS);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/search', { params: { q: query.trim() } });
        setResults({ ...EMPTY_RESULTS, ...data });
      } catch {
        setResults(EMPTY_RESULTS);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const quickPages = [
    { label: 'Revenue Dashboard', to: '/dashboard', icon: LayoutDashboard, show: true },
    { label: 'AI Insights & Forecast', to: '/insights', icon: BrainCircuit, show: true },
    { label: 'Sales Pipeline (Kanban)', to: '/pipeline', icon: Kanban, show: true },
    { label: 'Leads Directory', to: '/leads', icon: UserCheck, show: true },
    { label: 'Companies & Accounts', to: '/companies', icon: Building2, show: true },
    { label: 'Contacts Directory', to: '/contacts', icon: Contact2, show: true },
    { label: 'Tasks & Follow-Ups', to: '/tasks', icon: CheckSquare, show: true },
    { label: 'Activity Feed', to: '/activities', icon: Activity, show: true },
    { label: 'Workspace Settings', to: '/settings', icon: Settings, show: true },
    { label: 'Team Management', to: '/team', icon: Users, show: user?.role === 'SUPER_ADMIN' },
    { label: 'Subscription & Billing', to: '/billing', icon: CreditCard, show: user?.role === 'SUPER_ADMIN' },
  ].filter((p) => p.show && p.label.toLowerCase().includes(query.toLowerCase()));

  function go(path: string) {
    navigate(path);
    setQuery('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-start justify-center pt-16 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search deals, leads, companies, contacts, tasks..."
            className="flex-1 text-sm outline-none text-slate-900"
          />
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2 space-y-3">
          {loading && <div className="px-3 py-2 text-xs text-slate-400">Searching workspace...</div>}

          {results.deals.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Deals</div>
              {results.deals.map((deal) => (
                <button key={deal.id} onClick={() => go('/pipeline')} className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 text-left text-sm">
                  <span className="font-medium text-slate-800 flex items-center gap-2"><Kanban className="w-4 h-4 text-indigo-500" /> {deal.title}</span>
                  <span className="text-xs font-semibold text-indigo-600">${Number(deal.value).toLocaleString()}</span>
                </button>
              ))}
            </div>
          )}

          {results.companies.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Companies</div>
              {results.companies.map((c) => (
                <button key={c.id} onClick={() => go('/companies')} className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-blue-50 text-left text-sm">
                  <span className="font-medium text-slate-800 flex items-center gap-2"><Building2 className="w-4 h-4 text-blue-500" /> {c.name}</span>
                  <span className="text-xs text-slate-500">{c.industry}</span>
                </button>
              ))}
            </div>
          )}

          {results.contacts.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Contacts</div>
              {results.contacts.map((c) => (
                <button key={c.id} onClick={() => go('/contacts')} className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-emerald-50 text-left text-sm">
                  <span className="font-medium text-slate-800 flex items-center gap-2"><Contact2 className="w-4 h-4 text-emerald-500" /> {c.firstName} {c.lastName}</span>
                  <span className="text-xs text-slate-500">{c.jobTitle || c.email}</span>
                </button>
              ))}
            </div>
          )}

          {results.leads.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Leads</div>
              {results.leads.map((lead) => (
                <button key={lead.id} onClick={() => go('/leads')} className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-purple-50 text-left text-sm">
                  <span className="font-medium text-slate-800 flex items-center gap-2"><UserCheck className="w-4 h-4 text-purple-500" /> {lead.name}</span>
                  <span className="text-xs text-slate-500">{lead.company}</span>
                </button>
              ))}
            </div>
          )}

          {results.tasks.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Tasks</div>
              {results.tasks.map((task) => (
                <button key={task.id} onClick={() => go('/tasks')} className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-amber-50 text-left text-sm">
                  <span className="font-medium text-slate-800 flex items-center gap-2"><CheckSquare className="w-4 h-4 text-amber-500" /> {task.title}</span>
                  <span className="text-xs text-slate-500">{task.priority}</span>
                </button>
              ))}
            </div>
          )}

          {quickPages.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Jump to Page</div>
              {quickPages.map((page) => {
                const Icon = page.icon;
                return (
                  <button key={page.to} onClick={() => go(page.to)} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 text-left text-sm text-slate-700">
                    <Icon className="w-4 h-4 text-slate-400" />
                    {page.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-400 flex justify-between">
          <span>Scoped strictly to {user?.organizationName}</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
