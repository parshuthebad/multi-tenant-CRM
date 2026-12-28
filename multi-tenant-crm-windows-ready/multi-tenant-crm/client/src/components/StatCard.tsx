import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  iconClassName?: string;
  subtitle?: string;
  trend?: string;
  trendPositive?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  iconClassName = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  subtitle,
  trend,
  trendPositive = true,
}: StatCardProps) {
  return (
    <div className="bg-white dark:bg-[#0f0f0f] p-4 rounded-xl border border-neutral-200/80 dark:border-[#222222] hover:border-emerald-500/40 dark:hover:border-emerald-500/35 transition">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider leading-snug">
            {label}
          </div>
          <div className="text-2xl font-semibold text-neutral-900 dark:text-white mt-1.5 tracking-tight tabular-nums">
            {value}
          </div>
        </div>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconClassName}`}>
          <Icon className="w-4 h-4" strokeWidth={1.9} />
        </div>
      </div>
      {(subtitle || trend) && (
        <div className="mt-2.5 flex items-center gap-2 text-[11px]">
          {trend && (
            <span
              className={`px-1.5 py-0.5 rounded font-semibold ${
                trendPositive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              {trend}
            </span>
          )}
          {subtitle && <span className="text-neutral-500 dark:text-neutral-400 leading-snug">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
