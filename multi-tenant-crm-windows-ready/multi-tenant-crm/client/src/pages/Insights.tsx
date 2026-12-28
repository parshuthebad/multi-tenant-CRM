import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { api } from '../api/axios';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';

const STAGE_PROBABILITY: Record<string, number> = {
  LEAD: 0.1,
  CONTACTED: 0.25,
  PROPOSAL: 0.5,
  NEGOTIATION: 0.75,
  CLOSED_WON: 1.0,
};

interface AnalyticsData {
  mrr: number;
  totalPipelineValue: number;
  closedWonValue: number;
  activeDeals: number;
  winRate: number;
  dealsByStage: { stage: string; count: number; totalValue: number }[];
  leadsByStatus?: { status: string; count: number }[];
  totals?: { companies: number; contacts: number; leads: number; openTasks: number; completedTasks: number };
  upcomingTasks?: { id: string; dueDate?: string | null; priority: string }[];
}

export function Insights() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState(100000);

  useEffect(() => {
    api.get('/analytics/summary').then((res) => {
      setData(res.data);
      const suggested = Math.max(50000, Math.round((res.data.closedWonValue + res.data.totalPipelineValue * 0.5) / 10000) * 10000);
      setTarget(suggested);
    }).finally(() => setLoading(false));
  }, []);

  const forecast = useMemo(() => {
    if (!data) return null;
    const stageRows = data.dealsByStage.map((row) => {
      const prob = STAGE_PROBABILITY[row.stage] ?? 0.2;
      const weighted = Math.round(row.totalValue * prob);
      return {
        stage: row.stage.replace('_', ' '),
        probability: Math.round(prob * 100),
        rawValue: row.totalValue,
        weightedValue: weighted,
        count: row.count,
      };
    });

    const weightedTotal = stageRows.reduce((s, r) => s + r.weightedValue, 0);
    const totalDeals = data.dealsByStage.reduce((s, r) => s + r.count, 0);
    const avgDealSize = totalDeals > 0 ? Math.round((data.totalPipelineValue + data.closedWonValue) / totalDeals) : 0;
    const attainment = target > 0 ? Math.min(200, Math.round((weightedTotal / target) * 100)) : 0;
    const gap = Math.max(0, target - weightedTotal);

    const qualifiedLeads = data.leadsByStatus?.find((l) => l.status === 'QUALIFIED')?.count ?? 0;
    const overdueTasks = (data.upcomingTasks || []).filter((t) => t.dueDate && new Date(t.dueDate) < new Date()).length;
    const negotiationValue = data.dealsByStage.find((d) => d.stage === 'NEGOTIATION')?.totalValue ?? 0;

    // Health score 0-100 combining win rate, active deals, tasks, and qualified leads
    const healthScore = Math.min(
      100,
      Math.max(
        15,
        Math.round(data.winRate * 0.4 + Math.min(30, data.activeDeals * 5) + (overdueTasks === 0 ? 20 : Math.max(0, 20 - overdueTasks * 6)) + Math.min(10, qualifiedLeads * 3))
      )
    );

    const recommendations: { title: string; detail: string; to: string; cta: string; tone: 'indigo' | 'amber' | 'emerald' }[] = [];
    if (overdueTasks > 0) {
      recommendations.push({
        title: `Clear ${overdueTasks} overdue follow-up task${overdueTasks > 1 ? 's' : ''}`,
        detail: 'Fast follow-ups lift close rates significantly. Prioritize urgent items first.',
        to: '/tasks',
        cta: 'Open Tasks',
        tone: 'amber',
      });
    }
    if (qualifiedLeads > 0) {
      recommendations.push({
        title: `Convert ${qualifiedLeads} qualified lead${qualifiedLeads > 1 ? 's' : ''} into deals`,
        detail: 'Moving qualified leads to Proposal keeps next-quarter pipeline balanced.',
        to: '/leads',
        cta: 'Review Leads',
        tone: 'indigo',
      });
    }
    if (negotiationValue > 0) {
      recommendations.push({
        title: `Accelerate $${negotiationValue.toLocaleString()} in Negotiation`,
        detail: 'Deals in Negotiation carry a 75% win probability—schedule closing calls this week.',
        to: '/pipeline',
        cta: 'Open Pipeline',
        tone: 'emerald',
      });
    }
    if (recommendations.length === 0) {
      recommendations.push({
        title: 'Add more top-of-funnel opportunities',
        detail: 'Capture fresh leads or create deals to build a stronger quarterly forecast.',
        to: '/leads',
        cta: 'Add Leads',
        tone: 'indigo',
      });
    }

    return { stageRows, weightedTotal, avgDealSize, attainment, gap, healthScore, recommendations };
  }, [data, target]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-72 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 bg-white rounded-xl border border-slate-200" />)}
        </div>
        <div className="h-80 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  if (!data || !forecast) return <div className="text-red-600">Could not load forecast data.</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BrainCircuit}
        iconColor="bg-gradient-to-br from-indigo-600 to-violet-600 text-white"
        title="Smart Insights & Forecast"
        subtitle="Weighted revenue projections, pipeline health score, and next-best actions."
        actions={
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Live Predictive Model
          </span>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Weighted Forecast"
          value={`$${forecast.weightedTotal.toLocaleString()}`}
          icon={TrendingUp}
          iconClassName="bg-indigo-50 text-indigo-600"
          subtitle="Probability-adjusted pipeline"
        />
        <StatCard
          label="Quota Attainment"
          value={`${forecast.attainment}%`}
          icon={Target}
          iconClassName={forecast.attainment >= 100 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}
          subtitle={forecast.gap === 0 ? 'Target exceeded!' : `$${forecast.gap.toLocaleString()} gap remaining`}
        />
        <StatCard
          label="Avg Deal Size"
          value={`$${forecast.avgDealSize.toLocaleString()}`}
          icon={Trophy}
          iconClassName="bg-purple-50 text-purple-600"
          subtitle="Across all pipeline stages"
        />
        <StatCard
          label="Health Score"
          value={`${forecast.healthScore}/100`}
          icon={Zap}
          iconClassName={forecast.healthScore >= 70 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}
          subtitle={forecast.healthScore >= 70 ? 'Healthy momentum' : 'Needs attention'}
        />
      </div>

      {/* Interactive Target Simulator */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" /> Interactive Quarterly Quota Simulator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Adjust your revenue target to see live attainment against your weighted pipeline.</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500 uppercase font-semibold">Quota Target</div>
            <div className="text-xl font-bold text-indigo-600">${target.toLocaleString()}</div>
          </div>
        </div>
        <input
          type="range"
          min={25000}
          max={500000}
          step={5000}
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
          className="w-full accent-indigo-600 cursor-pointer"
        />
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              forecast.attainment >= 100 ? 'bg-emerald-500' : forecast.attainment >= 70 ? 'bg-indigo-600' : 'bg-amber-500'
            }`}
            style={{ width: `${Math.min(100, forecast.attainment)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-500 font-medium">
          <span>Weighted Forecast: ${forecast.weightedTotal.toLocaleString()}</span>
          <span>{forecast.attainment}% of ${target.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" /> Raw vs. Weighted Pipeline Value ($)
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecast.stageRows} margin={{ bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="stage"
                  interval={0}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v: string) => (v === 'CLOSED WON' ? 'Won' : v.charAt(0) + v.slice(1).toLowerCase())}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="rawValue" name="Total Value ($)" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="weightedValue" name="Weighted Forecast ($)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" /> Recommended Actions
          </h2>
          <div className="space-y-3">
            {forecast.recommendations.map((rec) => (
              <div
                key={rec.title}
                className={`p-4 rounded-xl border space-y-2 ${
                  rec.tone === 'amber'
                    ? 'bg-amber-50/60 border-amber-200'
                    : rec.tone === 'emerald'
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : 'bg-indigo-50/60 border-indigo-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {rec.tone === 'amber' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs font-bold text-slate-900">{rec.title}</div>
                </div>
                <p className="text-xs text-slate-600">{rec.detail}</p>
                <Link
                  to={rec.to}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                >
                  {rec.cta} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stage Probability Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
          Forecast Probability Breakdown
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
            <tr>
              <th className="p-3.5">Stage</th>
              <th className="p-3.5">Deals</th>
              <th className="p-3.5">Win Probability</th>
              <th className="p-3.5">Raw Value</th>
              <th className="p-3.5 text-right">Weighted Forecast</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {forecast.stageRows.map((row) => (
              <tr key={row.stage} className="hover:bg-slate-50 transition">
                <td className="p-3.5 font-semibold text-slate-900">{row.stage}</td>
                <td className="p-3.5 text-slate-600">{row.count}</td>
                <td className="p-3.5">
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                    {row.probability}%
                  </span>
                </td>
                <td className="p-3.5 text-slate-600">${row.rawValue.toLocaleString()}</td>
                <td className="p-3.5 text-right font-bold text-emerald-700">${row.weightedValue.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
