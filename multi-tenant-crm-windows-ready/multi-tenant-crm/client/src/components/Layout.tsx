import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BrainCircuit,
  Building2,
  CheckSquare,
  Contact2,
  CreditCard,
  HelpCircle,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { CommandPalette } from './CommandPalette';
import { OfflineBanner } from './OfflineBanner';
import { AvatarInitials } from './Badge';
import { QuickAddMenu } from './QuickAddMenu';
import { NotificationsPopover } from './NotificationsPopover';
import { ShortcutsModal } from './ShortcutsModal';

interface NavGroup {
  title: string;
  items: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    roles: string[];
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
      { to: '/insights', label: 'AI Forecast', icon: BrainCircuit, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
      { to: '/activities', label: 'Activity Feed', icon: Activity, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
    ],
  },
  {
    title: 'Sales & CRM',
    items: [
      { to: '/pipeline', label: 'Pipeline', icon: Kanban, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
      { to: '/leads', label: 'Leads', icon: UserCheck, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
      { to: '/companies', label: 'Companies', icon: Building2, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
      { to: '/contacts', label: 'Contacts', icon: Contact2, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
    ],
  },
  {
    title: 'Productivity',
    items: [
      { to: '/tasks', label: 'Tasks', icon: CheckSquare, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { to: '/team', label: 'Team', icon: Users, roles: ['SUPER_ADMIN'] },
      { to: '/billing', label: 'Billing', icon: CreditCard, roles: ['SUPER_ADMIN'] },
      { to: '/audit', label: 'Security & Audit', icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
      { to: '/settings', label: 'Settings', icon: Settings, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_REP'] },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('pulsecrm-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pulsecrm-sidebar-collapsed', String(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === '?' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const currentPage = ALL_ITEMS.find((i) => i.to === location.pathname);

  const sidebarContent = (isCompact: boolean) => (
    <>
      <div className={`h-12 px-4 border-b border-neutral-200/80 dark:border-[#1f1f1f] flex items-center ${isCompact ? 'justify-center' : 'justify-between'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shrink-0">
            <Zap className="w-3.5 h-3.5 text-black" strokeWidth={2.5} />
          </div>
          {!isCompact && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[14px] tracking-tight text-neutral-900 dark:text-white truncate">PulseCRM</span>
              <span
                className={`inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
                  user?.plan === 'PRO'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" /> {user?.plan}
              </span>
            </div>
          )}
        </div>
        <button onClick={() => setMobileOpen(false)} className="md:hidden text-neutral-400 hover:text-neutral-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => user && item.roles.includes(user.role));
          if (!visibleItems.length) return null;
          return (
            <div key={group.title}>
              {!isCompact && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                  {group.title}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      title={isCompact ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`relative flex items-center ${isCompact ? 'justify-center px-2' : 'gap-2.5 px-2.5'} py-1.5 rounded-lg text-[13px] font-medium transition ${
                        active
                          ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                          : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.04] dark:hover:text-neutral-100'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-emerald-500" />
                      )}
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400 dark:text-neutral-500'}`} strokeWidth={active ? 2.2 : 1.8} />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-neutral-200/80 dark:border-[#1f1f1f] space-y-2">
        {!isCompact && (
          <div className="flex items-center gap-2.5 px-1.5 py-1">
            <AvatarInitials name={user?.fullName || 'User'} size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">{user?.fullName}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">{user?.organizationName}</div>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          title={isCompact ? 'Sign Out' : undefined}
          className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] text-[11px] font-medium text-neutral-700 dark:text-neutral-300 transition border border-neutral-200/80 dark:border-[#222222]"
        >
          <LogOut className="w-3.5 h-3.5" />
          {!isCompact && <span>Sign Out</span>}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#050505]">
      <OfflineBanner />
      <div className="flex-1 flex min-h-0">
        <aside
          className={`hidden md:flex ${
            collapsed ? 'w-[60px]' : 'w-56'
          } bg-white dark:bg-[#0a0a0a] text-neutral-900 dark:text-neutral-100 border-r border-neutral-200/80 dark:border-[#1f1f1f] flex-col shrink-0 transition-all duration-200`}
        >
          {sidebarContent(collapsed)}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-60 max-w-[80vw] bg-white dark:bg-[#0a0a0a] text-neutral-900 dark:text-neutral-100 border-r border-neutral-200 dark:border-[#1f1f1f] flex flex-col z-10">
              {sidebarContent(false)}
            </aside>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          {/* Trae-style slim top command bar */}
          <header className="sticky top-0 z-30 h-12 bg-white/90 dark:bg-[#0a0a0a]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-[#1f1f1f] px-3 md:px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="md:hidden p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCollapsed((prev) => !prev)}
                className="hidden md:inline-flex p-1.5 rounded-md text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition"
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
              <div className="flex items-center gap-1.5 text-[13px] min-w-0">
                <span className="font-medium text-neutral-900 dark:text-white truncate">
                  {currentPage?.label || 'Workspace'}
                </span>
              </div>
            </div>

            {/* Centered IDE Command Palette pill */}
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden lg:flex items-center justify-between w-80 px-3 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200/70 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-neutral-200/80 dark:border-[#222222] text-xs text-neutral-500 dark:text-neutral-400 transition"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5" /> Search deals, leads, commands...
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#0a0a0a] border border-neutral-200 dark:border-[#2a2a2a] text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                onClick={() => setPaletteOpen(true)}
                className="lg:hidden p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition"
                title="Search (Ctrl+K)"
              >
                <Search className="w-4 h-4" />
              </button>
              <QuickAddMenu />
              <NotificationsPopover />
              <button
                onClick={toggleTheme}
                className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-emerald-400" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setHelpOpen(true)}
                className="hidden sm:inline-flex p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition"
                title="Shortcuts & Help (?)"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <div className="max-w-[1400px] mx-auto">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ShortcutsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
