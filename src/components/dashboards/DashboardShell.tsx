import React, { useState } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';

export interface SidebarNavItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface DashboardShellProps<T extends string> {
  portalTitle: string;
  portalSubtitle: string;
  userName: string;
  userMeta: string;
  avatarUrl?: string;
  navItems: SidebarNavItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  collapsibleSidebar?: boolean;
  headerCenter?: React.ReactNode;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell<T extends string>({
  portalTitle,
  portalSubtitle,
  userName,
  userMeta,
  avatarUrl,
  navItems,
  activeId,
  onSelect,
  collapsibleSidebar = false,
  headerCenter,
  headerActions,
  children,
}: DashboardShellProps<T>) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const renderSidebarBody = (compact: boolean) => (
    <div className="flex h-full flex-col justify-between p-3.5">
      <div className="space-y-4">
        <div
          className={`rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] ${
            compact ? 'p-2 flex justify-center' : 'p-3.5'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              title={compact ? `${userName} (${userMeta})` : undefined}
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#1677FF]/40 bg-[#071329] font-display text-xs font-bold text-[#00E5FF]"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={userName} className="h-full w-full object-cover" />
              ) : (
                userName.slice(0, 2).toUpperCase()
              )}
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {userName}
                </p>
                <p className="truncate font-mono text-[11px] text-[#1677FF] dark:text-[#00E5FF]">
                  {userMeta}
                </p>
              </div>
            )}
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={compact ? item.label : undefined}
                aria-label={item.label}
                onClick={() => {
                  onSelect(item.id);
                  setDrawerOpen(false);
                }}
                className={`relative flex w-full items-center ${
                  compact ? 'justify-center px-2 py-2.5' : 'justify-between gap-2 px-3 py-2.5'
                } rounded-lg text-left text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#1677FF] text-white shadow-[0_0_20px_-6px_rgba(22,119,255,0.75)]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#050B18] hover:text-slate-900 dark:hover:text-[#00E5FF]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0">{item.icon}</span>
                  {!compact && <span className="truncate">{item.label}</span>}
                </span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={
                      compact
                        ? 'absolute -right-1 -top-1 rounded-full bg-[#00E5FF] px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#050B18]'
                        : `rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[#1677FF]/15 text-[#1677FF] dark:bg-[#00E5FF]/15 dark:text-[#00E5FF]'
                          }`
                    }
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {!compact && (
        <div className="mt-6 rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18]/70 p-3 text-[11px] text-slate-500 dark:text-slate-400">
          <p className="font-semibold text-slate-700 dark:text-[#00E5FF]">CAMPUS AYTI ACADEMY</p>
          <p className="mt-0.5">IT Center Oltinko‘l · Andijon</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1677FF]/25 pb-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Panel menyusi"
            className="lg:hidden rounded-lg border border-slate-300 dark:border-[#1677FF]/40 p-2 text-slate-700 dark:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
          {collapsibleSidebar && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Yon menyuni ochish' : 'Yon menyuni yig‘ish'}
              title={sidebarCollapsed ? 'Yon menyuni ochish' : 'Yon menyuni yig‘ish'}
              className="hidden lg:inline-flex rounded-lg border border-slate-300 dark:border-[#1677FF]/40 p-2 text-slate-700 dark:text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
              {portalSubtitle}
            </p>
            <h1 className="truncate font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {portalTitle}
            </h1>
          </div>
        </div>

        {headerCenter && <div className="w-full lg:w-auto lg:flex-1 lg:max-w-md">{headerCenter}</div>}

        {headerActions && <div className="flex flex-wrap items-center gap-2.5">{headerActions}</div>}
      </div>

      <div className="mt-6 flex flex-col lg:flex-row gap-6 items-start">
        <aside
          className={`hidden lg:block shrink-0 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329]/95 cyber-glow-border transition-all duration-200 ${
            collapsibleSidebar && sidebarCollapsed ? 'w-20' : 'w-72'
          }`}
        >
          {renderSidebarBody(collapsibleSidebar && sidebarCollapsed)}
        </aside>

        <section className="flex-1 w-full min-w-0 space-y-6">{children}</section>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/70 backdrop-blur-xs">
          <div className="relative h-full w-72 max-w-[85vw] overflow-y-auto border-r border-[#1677FF]/30 bg-white dark:bg-[#071329]">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Yopish"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="pt-8 h-full">{renderSidebarBody(false)}</div>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}
    </div>
  );
}
