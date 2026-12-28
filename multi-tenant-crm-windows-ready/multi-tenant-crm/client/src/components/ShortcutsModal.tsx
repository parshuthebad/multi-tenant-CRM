import { Keyboard, Sparkles, Zap } from 'lucide-react';
import { Modal } from './Modal';

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const shortcuts = [
    { keys: 'Ctrl + K / Cmd + K', label: 'Open Global Command Palette' },
    { keys: '?', label: 'Open Keyboard Shortcuts & Help' },
    { keys: 'Escape', label: 'Close active modal or drawer' },
  ];

  const tips = [
    'Use the + Quick Add button in the top bar to create Leads, Deals, Companies, Contacts, or Tasks from any page.',
    'Convert qualified Leads straight into Pipeline Deals with one click.',
    'Toggle Dark / Light theme or collapse the sidebar for wider Kanban boards.',
    'Use AI Insights & Forecast to simulate quarterly revenue targets in real time.',
  ];

  return (
    <Modal open={open} onClose={onClose} title="Shortcuts & Quick Guide" icon={Keyboard} size="sm">
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Keyboard Shortcuts</div>
          {shortcuts.map((s) => (
            <div key={s.keys} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
              <span className="text-slate-600">{s.label}</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-700">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Pro Tips
          </div>
          <ul className="space-y-2">
            {tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2 text-xs text-slate-600">
                <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
