import {
  AlertCircle,
  ArrowRightCircle,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
  Zap,
} from 'lucide-react';

export function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, { cls: string; icon: typeof Zap }> = {
    URGENT: { cls: 'bg-rose-50 text-rose-700 border-rose-200', icon: Flame },
    HIGH: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertCircle },
    MEDIUM: { cls: 'bg-sky-50 text-sky-700 border-sky-200', icon: Zap },
    LOW: { cls: 'bg-slate-100 text-slate-600 border-slate-200', icon: Clock },
  };
  const cfg = map[priority] || map.MEDIUM;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      <Icon className="w-3 h-3" /> {priority}
    </span>
  );
}

export function TaskStatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string; icon: typeof Clock }> = {
    TODO: { cls: 'bg-slate-100 text-slate-700 border-slate-200', label: 'To Do', icon: Clock },
    IN_PROGRESS: { cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'In Progress', icon: ArrowRightCircle },
    DONE: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Done', icon: CheckCircle2 },
  };
  const cfg = map[status] || map.TODO;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

export function LeadStatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; icon: typeof Sparkles }> = {
    NEW: { cls: 'bg-sky-50 text-sky-700 border-sky-200', icon: Sparkles },
    CONTACTED: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: Mail },
    QUALIFIED: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    LOST: { cls: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle },
  };
  const cfg = map[status] || map.NEW;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      <Icon className="w-3 h-3" /> {status}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { cls: string; label: string; icon: typeof Crown }> = {
    SUPER_ADMIN: { cls: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Super Admin', icon: Crown },
    MANAGER: { cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'Manager', icon: ShieldCheck },
    SALES_REP: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Sales Rep', icon: UserCheck },
  };
  const cfg = map[role] || map.SALES_REP;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      <Icon className="w-3.5 h-3.5" /> {cfg.label}
    </span>
  );
}

export function ActivityTypeBadge({ type }: { type: string }) {
  const map: Record<string, { cls: string; icon: typeof MessageSquare; label: string }> = {
    CALL: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Phone, label: 'Call' },
    EMAIL: { cls: 'bg-sky-50 text-sky-700 border-sky-200', icon: Mail, label: 'Email' },
    NOTE: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: MessageSquare, label: 'Note' },
    STAGE_CHANGE: { cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: ArrowRightCircle, label: 'Stage Change' },
  };
  const cfg = map[type] || map.NOTE;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

export function AvatarInitials({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  const colors = [
    'bg-indigo-100 text-indigo-700',
    'bg-emerald-100 text-emerald-700',
    'bg-sky-100 text-sky-700',
    'bg-purple-100 text-purple-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
  ];
  const colorIdx = name.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % colors.length;
  const sizeCls = size === 'sm' ? 'w-7 h-7 text-[10px]' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-9 h-9 text-xs';

  return (
    <div className={`${sizeCls} ${colors[colorIdx]} rounded-full font-bold flex items-center justify-center shrink-0`}>
      {initials || '?'}
    </div>
  );
}
