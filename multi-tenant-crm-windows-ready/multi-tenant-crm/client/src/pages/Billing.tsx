import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, CreditCard, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';

export function Billing() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const status = searchParams.get('status');
    if (status === 'success') {
      notify('Payment received! Your workspace is upgrading to PRO.', 'success');
      setSearchParams({}, { replace: true });
    } else if (status === 'cancelled') {
      notify('Checkout cancelled. Your current plan was not changed.', 'info');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, notify]);

  async function handleUpgrade() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/billing/create-checkout');
      if (data.mode === 'stripe' && data.url) {
        window.location.href = data.url;
        return;
      }
      await api.post('/billing/simulate-upgrade');
      notify('Workspace upgraded to PRO (Free Sandbox Simulator)! Reloading...', 'success');
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not complete upgrade. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        icon={CreditCard}
        iconColor="bg-emerald-600 text-white"
        title="Subscription & Billing"
        subtitle={`Active Plan: ${user?.plan} • Managed with Stripe (local simulator fallback included)`}
      />

      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
              <Zap className="w-3.5 h-3.5" /> STARTER
            </div>
            <h2 className="text-xl font-bold mt-3">FREE Plan</h2>
            <p className="text-4xl font-bold mt-2">$0 <span className="text-sm font-normal text-slate-500">/mo</span></p>
            <ul className="mt-6 space-y-3 text-sm text-slate-600">
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-emerald-500" /> Up to 3 team members</li>
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-emerald-500" /> Kanban Pipeline, Leads, Companies & Contacts</li>
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-emerald-500" /> Tasks & Activity Timeline</li>
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-emerald-500" /> Basic Analytics Dashboard</li>
            </ul>
          </div>
          <div className="mt-8 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-center text-sm font-semibold">
            {user?.plan === 'FREE' ? 'Current Active Plan' : 'Included in PRO'}
          </div>
        </div>

        <div className="bg-slate-900 text-white p-7 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" /> RECOMMENDED
            </div>
            <h2 className="text-xl font-bold mt-3">PRO Plan</h2>
            <p className="text-4xl font-bold mt-2">$49 <span className="text-sm font-normal text-slate-400">/mo</span></p>
            <ul className="mt-6 space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-indigo-400" /> Unlimited team members & RBAC roles</li>
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-indigo-400" /> Redis-accelerated Analytics & CSV Export</li>
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-indigo-400" /> Full Companies, Contacts, Tasks & Activity Audit</li>
              <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-indigo-400" /> Priority Enterprise Support</li>
            </ul>
          </div>
          <button
            onClick={handleUpgrade}
            disabled={loading || user?.plan === 'PRO'}
            className="mt-8 w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition disabled:opacity-50"
          >
            {user?.plan === 'PRO' ? 'Current Active Plan' : loading ? 'Upgrading...' : 'Upgrade to Pro'}
          </button>
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex items-center gap-3 text-xs text-indigo-900">
        <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0" />
        <span>
          If Stripe test keys are not configured in <code>server/.env</code>, clicking <strong>Upgrade to Pro</strong> automatically uses the built-in zero-key local billing simulator.
        </span>
      </div>
    </div>
  );
}
