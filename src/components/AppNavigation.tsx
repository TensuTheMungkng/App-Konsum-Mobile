import React from 'react';
import { Home, ShoppingBag, Route, History, User } from 'lucide-react';
import type { MainTab } from '../types/kube';

interface AppNavigationProps {
  currentTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onOpenProfile?: () => void;
  children: React.ReactNode;
  hideBottomNav?: boolean;
}

export function AppShell({
  currentTab,
  onSelectTab,
  onOpenProfile,
  children,
  hideBottomNav = false,
}: AppNavigationProps) {
  const navItems: Array<{ id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'order', label: 'Pesan', icon: ShoppingBag },
    { id: 'track', label: 'Lacak', icon: Route },
    { id: 'history', label: 'Riwayat', icon: History },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-[#D9D9D9] z-30">
        <div className="px-6 py-5 border-b border-[#D9D9D9]/70 flex items-center gap-2.5">
          <img
            src="/assets/images/logo-icon.png"
            alt="Logo Kube"
            className="h-8 w-8 object-contain"
          />
          <span className="font-inter text-xl font-black text-black tracking-tight">
            Kube
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#E0F2FE] text-[#0EA5E9]'
                    : 'text-black/60 hover:bg-slate-50 hover:text-black'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {onOpenProfile && (
          <div className="p-3 border-t border-[#D9D9D9]/70">
            <button
              type="button"
              onClick={onOpenProfile}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-black/70 hover:bg-slate-50 hover:text-black transition-colors whitespace-nowrap"
            >
              <User className="w-5 h-5 shrink-0 text-[#0EA5E9]" />
              <span>Profil Mitra</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        <div className="flex-1 w-full max-w-5xl mx-auto">{children}</div>
      </div>

      {/* Mobile Fixed Bottom Navigation (matching CustomBottomNav) */}
      {!hideBottomNav && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#D9D9D9] grid grid-cols-4 h-16"
          aria-label="Navigasi Utama"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#0EA5E9]' : 'text-black/50'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                <span className={`text-[12px] ${active ? 'font-bold' : 'font-normal'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
