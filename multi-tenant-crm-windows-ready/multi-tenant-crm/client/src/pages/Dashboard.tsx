import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity as ActivityIcon,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  Contact2,
  DollarSign,
  Download,
  Kanban,
  LayoutDashboard,
  TrendingUp,
  Trophy,
  UserCheck,
  Zap,
} from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { ActivityTypeBadge, PriorityBadge } from '../components/Badge';

interface AnalyticsSummary {
  mrr: number;
  totalPipelineValue: number;
  closedWonValue: number;
  activeDeals: number;
  winRate: number;
  cached: boolean;
  dealsByStage: { stage: string; count: number; totalValue: number }[];
  leadsByStatus?: { status: string; count: number }[];
  totals?: {
    companies: number;
    contacts: number;
    leads: number;
    openTasks: number;
    completedTasks: number;
  };
  recentActivities?: {
    id: string;
    type: string;
    content: string;
    createdAt: string;
    user: { fullName: string };
    deal: { title: string; stage: string };
  }[];
  upcomingTasks?: {
    id: string;
    title: string;
    priority: string;
    dueDate?: string | null;
    deal?: { title: string } | null;
  }[];
}

const LEAD_COLORS: Record<string, string> = {
  NEW: '#0ea5e9',
  CONTACTED: '#f59e0b',
  QUALIFIED: '#10b981',
  LOST: '#f43f5e',
};

export function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/summary').then((res) => setSummary(res.data)).finally(() => setLoading(false));
  }, []);

  async function handleExportCsv() {
    const res = await api.get('/analytics/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    try {
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'crm-deals-export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      window.URL.revokeObjectURL(url);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-72 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 bg-white rounded-xl border border-slate-200" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white rounded-xl border border-slate-200" />
          <div className="h-80 bg-white rounded-xl border border-slate-200" />
        </div>
      </div>
    );
  }
  if (!summary) return <div className="text-red-600 p-4 bg-red-50 rounded-xl border border-red-200">Failed to load analytics.</div>;

  const canExport = user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';
  const totals = summary.totals ?? { companies: 0, contacts: 0, leads: 0, openTasks: 0, completedTasks: 0 };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        iconColor="bg-indigo-600 text-white"
        title="Revenue Dashboard"
        subtitle={`Real-time metrics for ${user?.organizationName}`}
        actions={
          <>
            {summary.cached && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                <Zap className="w-3.5 h-3.5" /> Redis Cached
              </span>
            )}
            {canExport && (
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition shadow-sm"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            )}
          </>
        }
      />

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="MRR"
          value={`$${summary.mrr.toLocaleString()}`}
          icon={DollarSign}
          iconClassName="bg-emerald-50 text-emerald-600"
          subtitle={`$${summary.closedWonValue.toLocaleString()} closed won`}
        />
        <StatCard
          label="Open Pipeline"
          value={`$${summary.totalPipelineValue.toLocaleString()}`}
          icon={TrendingUp}
          iconClassName="bg-indigo-50 text-indigo-600"
          subtitle="Across active stages"
        />
        <StatCard
          label="Active Deals"
          value={summary.activeDeals}
          icon={Briefcase}
          iconClassName="bg-sky-50 text-sky-600"
          subtitle="Currently in motion"
        />
        <StatCard
          label="Win Rate"
          value={`${summary.winRate}%`}
          icon={Trophy}
          iconClassName="bg-amber-50 text-amber-600"
          subtitle="Closed won conversion"
        />
      </div>

      {/* CRM Entity Snapshot Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Companies', value: totals.companies, to: '/companies', icon: Building2, color: 'text-blue-600 bg-blue-50' },
          { label: 'Contacts', value: totals.contacts, to: '/contacts', icon: Contact2, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Leads', value: totals.leads, to: '/leads', icon: UserCheck, color: 'text-purple-600 bg-purple-50' },
          { label: 'Open Tasks', value: totals.openTasks, to: '/tasks', icon: CheckSquare, color: 'text-amber-600 bg-amber-50' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="bg-white p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-lg font-bold text-slate-900 leading-tight">{item.value}</div>
                  <div className="text-xs text-slate-500">{item.label}</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition" />
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Kanban className="w-4 h-4 text-indigo-600" /> Deal Value by Stage ($)
            </h2>
            <Link to="/pipeline" className="text-xs font-semibold text-indigo-600 hover:underline">View Pipeline →</Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.dealsByStage} margin={{ bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="stage"
                  interval={0}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v: string) =>
                    v === 'CLOSED_WON' ? 'Won' : v.charAt(0) + v.slice(1).toLowerCase()
                  }
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="totalValue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2 mb-4">
            <UserCheck className="w-4 h-4 text-purple-600" /> Lead Status Mix
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary.leadsByStatus || []}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {(summary.leadsByStatus || []).map((entry) => (
                    <Cell key={entry.status} fill={LEAD_COLORS[entry.status] || '#64748b'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-3">
            {(summary.leadsByStatus || []).map((entry) => (
              <div key={entry.status} className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="flex items-center gap-1.5 text-slate-600 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: LEAD_COLORS[entry.status] || '#64748b' }} />
                  <span className="truncate">{entry.status}</span>
                </span>
                <span className="font-bold text-slate-900 shrink-0 pl-1">{entry.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Deal Count Chart + Recent Activity & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-sky-600" /> Deal Count Curve
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.dealsByStage} margin={{ bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="stage"
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v: string) =>
                    v === 'CLOSED_WON' ? 'Won' : v.charAt(0) + v.slice(1).toLowerCase()
                  }
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#0ea5e9" fill="#e0f2fe" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-amber-500" /> Upcoming Tasks
            </h2>
            <Link to="/tasks" className="text-xs font-semibold text-indigo-600 hover:underline">All Tasks →</Link>
          </div>
          <div className="space-y-2.5 flex-1">
            {!summary.upcomingTasks?.length ? (
              <p className="text-sm text-slate-400">No pending tasks right now.</p>
            ) : (
              summary.upcomingTasks.map((t) => (
                <div key={t.id} className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-900 truncate">{t.title}</div>
                  <div className="flex items-center justify-between gap-2">
                    <PriorityBadge priority={t.priority} />
                    {t.dueDate && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="w-3 h-3" /> {new Date(t.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <ActivityIcon className="w-4 h-4 text-violet-600" /> Recent Activity
            </h2>
            <Link to="/activities" className="text-xs font-semibold text-indigo-600 hover:underline">Timeline →</Link>
          </div>
          <div className="space-y-2.5 flex-1">
            {!summary.recentActivities?.length ? (
              <p className="text-sm text-slate-400">No recent activities logged.</p>
            ) : (
              summary.recentActivities.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <ActivityTypeBadge type={a.type} />
                    <span className="text-[10px] text-slate-400">{a.user.fullName}</span>
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-2">{a.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
