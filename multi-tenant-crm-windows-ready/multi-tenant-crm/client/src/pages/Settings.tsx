import {
  Building2,
  CheckCircle2,
  Code2,
  ExternalLink,
  Keyboard,
  Lock,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/PageHeader';
import { AvatarInitials, RoleBadge } from '../components/Badge';

export function Settings() {
  const { user } = useAuth();
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const shortcuts = [
    { keys: 'Ctrl + K / Cmd + K', desc: 'Open Global Command Palette & Search' },
    { keys: 'Escape', desc: 'Close any open modal or palette' },
  ];

  const securityFeatures = [
    'Strict JWT tenantGuard isolates every Prisma query by organizationId',
    '15-minute in-memory Access Token + 7-day HTTP-only Refresh Token rotation',
    'OWASP Refresh Token reuse detection with automatic session revocation',
    'Atomic Redis Lua rate limiting & 60s cached analytics aggregations',
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        icon={SettingsIcon}
        iconColor="bg-slate-800 text-white"
        title="Workspace Settings"
        subtitle="Profile, tenant configuration, security posture, and developer shortcuts."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <User className="w-4 h-4 text-indigo-600" /> User Profile
          </div>
          <div className="flex items-center gap-4">
            <AvatarInitials name={user?.fullName || 'User'} size="lg" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 truncate">{user?.fullName}</div>
              <div className="text-sm text-slate-500 truncate">{user?.email}</div>
              <div className="mt-1.5">{user && <RoleBadge role={user.role} />}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Building2 className="w-4 h-4 text-blue-600" /> Organization Tenant
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Workspace Name</span>
              <span className="font-semibold text-slate-900">{user?.organizationName}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Current Plan</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                <Sparkles className="w-3 h-3" /> {user?.plan}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tenant ID</span>
              <code className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">{user?.organizationId.slice(0, 18)}...</code>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Multi-Tenant Security Architecture
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {securityFeatures.map((feat) => (
            <div key={feat} className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{feat}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Keyboard className="w-4 h-4 text-amber-500" /> Keyboard Shortcuts
          </div>
          <div className="space-y-2">
            {shortcuts.map((s) => (
              <div key={s.keys} className="flex items-center justify-between text-xs gap-3">
                <span className="text-slate-600">{s.desc}</span>
                <kbd className="px-2 py-1 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-700 whitespace-nowrap">{s.keys}</kbd>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Code2 className="w-4 h-4 text-purple-600" /> Developer Resources
          </div>
          <p className="text-xs text-slate-500">
            Inspect live OpenAPI / Swagger documentation and test tenant-scoped REST endpoints directly.
          </p>
          <a
            href={`${apiUrl}/docs`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            <Lock className="w-3.5 h-3.5" /> Open Swagger API Docs <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
