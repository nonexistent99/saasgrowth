"use client";

import { cn } from "@/lib/utils";
import type { Section } from "@/app/page";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import {
  LayoutDashboard,
  Search,
  CalendarDays,
  Music,
  UserCircle,
  Settings,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Zap,
  LogOut,
  Shield,
} from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface AppSidebarProps {
  activeSection: Section;
  onSectionChange: (section: Section) => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

const navItems: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "search", label: "Buscar Leads", icon: Search },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "music-lab", label: "Music Lab", icon: Music },
  { id: "profile", label: "Perfil", icon: UserCircle },
  { id: "billing", label: "Planos", icon: CreditCard },
  { id: "settings", label: "Configuracoes", icon: Settings },
];

export function AppSidebar({
  activeSection,
  onSectionChange,
  collapsed,
  onCollapsedChange,
}: AppSidebarProps) {
  const router = useRouter();
  const { data: profile } = useSWR("/api/profile", fetcher);
  const sub = profile?.subscription;
  const plan = sub?.plan || "free";
  const searchesUsed = sub?.searches_used || 0;
  const searchesLimit = sub?.searches_limit || 10;
  const usagePercent = Math.min(Math.round((searchesUsed / searchesLimit) * 100), 100);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen border-r border-sidebar-border transition-all duration-300 ease-out flex flex-col",
        "bg-sidebar/80 backdrop-blur-xl",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-primary glow-accent">
            <Zap className="w-5 h-5 text-primary-foreground" />
          </div>
          <span
            className={cn(
              "font-bold text-lg text-sidebar-foreground whitespace-nowrap transition-all duration-300 tracking-tight",
              collapsed ? "opacity-0 w-0" : "opacity-100 w-auto"
            )}
          >
            GrowthOS
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-primary" />
              )}
              <Icon className={cn("w-5 h-5 shrink-0 transition-all duration-200", isActive ? "text-primary" : "group-hover:scale-110")} />
              <span className={cn("whitespace-nowrap transition-all duration-300", collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100")}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Admin link (only for admins) */}
      {profile?.role === "admin" && (
        <div className="px-3 pb-2">
          <Link
            href="/admin"
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
              "text-warning bg-warning/10 border border-warning/20 hover:bg-warning/20"
            )}
          >
            <Shield className="w-5 h-5 shrink-0" />
            {!collapsed && <span>Admin Dashboard</span>}
          </Link>
        </div>
      )}

      {/* Plan badge */}
      {!collapsed && (
        <div className="px-3 pb-2">
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-semibold text-primary capitalize">Plano {plan}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {searchesUsed}/{searchesLimit} buscas usadas
            </p>
            <div className="mt-2 h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${usagePercent}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Footer: logout + collapse */}
      <div className="p-3 border-t border-sidebar-border flex flex-col gap-1">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          {!collapsed && <span>Sair</span>}
        </button>
        <button
          onClick={() => onCollapsedChange(!collapsed)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all duration-200"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : (
            <>
              <ChevronLeft className="w-5 h-5" />
              <span>Recolher</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
