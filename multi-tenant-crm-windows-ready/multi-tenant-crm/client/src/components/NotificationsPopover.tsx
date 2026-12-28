import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bell, CheckSquare, Clock } from 'lucide-react';
import { api } from '../api/axios';
import { PriorityBadge } from './Badge';

interface UpcomingTask {
  id: string;
  title: string;
  priority: string;
  dueDate?: string | null;
}

export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState<UpcomingTask[]>([]);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/analytics/summary')
      .then((res) => setTasks(res.data.upcomingTasks || []))
      .catch(() => setTasks([]))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const now = new Date();
  const overdueCount = tasks.filter((t) => t.dueDate && new Date(t.dueDate) < now).length;
  const badgeCount = overdueCount || tasks.length;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        title="Notifications & Due Tasks"
      >
        <Bell className="w-4 h-4" />
        {loaded && badgeCount > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white ${
              overdueCount > 0 ? 'bg-rose-500' : 'bg-indigo-600'
            }`}
          >
            {badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-indigo-500" /> Reminders & Tasks
            </span>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                <AlertCircle className="w-3 h-3" /> {overdueCount} overdue
              </span>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {tasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">You're all caught up!</div>
            ) : (
              tasks.map((t) => {
                const overdue = t.dueDate && new Date(t.dueDate) < now;
                return (
                  <Link
                    key={t.id}
                    to="/tasks"
                    onClick={() => setOpen(false)}
                    className="block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition space-y-1.5"
                  >
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{t.title}</div>
                    <div className="flex items-center justify-between">
                      <PriorityBadge priority={t.priority} />
                      {t.dueDate && (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${overdue ? 'text-rose-600' : 'text-slate-400'}`}>
                          <Clock className="w-3 h-3" /> {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
          <Link
            to="/tasks"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-slate-50 dark:bg-slate-800/60 hover:underline border-t border-slate-100 dark:border-slate-800"
          >
            View All Tasks →
          </Link>
        </div>
      )}
    </div>
  );
}
