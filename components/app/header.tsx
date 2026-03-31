"use client";

import { cn } from "@/lib/utils";
import type { Section } from "@/app/page";
import { Bell, Search, Coins, X, Check, CheckCheck } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface HeaderProps {
  activeSection: Section;
}

const sectionTitles: Record<Section, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Visao geral da performance" },
  search: { title: "Buscar Leads", subtitle: "Encontre oportunidades locais" },
  agenda: { title: "Agenda", subtitle: "Gerencie suas reunioes" },
  "music-lab": { title: "Music Lab", subtitle: "Crie jingles para seus clientes" },
  profile: { title: "Perfil", subtitle: "Dados da sua agencia" },
  settings: { title: "Configuracoes", subtitle: "Ajuste seus parametros" },
  billing: { title: "Planos & Faturamento", subtitle: "Gerencie sua assinatura" },
};

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export function AppHeader({ activeSection }: HeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const section = sectionTitles[activeSection];

  const { data: profile } = useSWR("/api/profile", fetcher);
  const { data: notifData } = useSWR("/api/notifications", fetcher, { refreshInterval: 15000 });
  const { data: creditData } = useSWR("/api/billing/credits", fetcher, { refreshInterval: 30000 });

  const notifications: Notification[] = notifData?.notifications ?? [];
  const unreadCount: number = notifData?.unread_count ?? 0;

  const creditBalance = creditData?.balance ?? 0;
  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notification_id: id }),
    });
    mutate("/api/notifications");
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mark_all: true }),
    });
    mutate("/api/notifications");
  };

  return (
    <header className="h-16 border-b border-border bg-background/60 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-lg font-semibold text-foreground leading-tight">{section.title}</h1>
          <p className="text-xs text-muted-foreground">{section.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className={cn("relative flex items-center transition-all duration-300", searchFocused ? "w-64" : "w-48")}>
          <Search className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar..."
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="w-full h-9 pl-9 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200 backdrop-blur-sm"
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-warning/5 border border-warning/10">
          <Coins className="w-3.5 h-3.5 text-warning" />
          <span className="text-xs font-medium text-warning">{creditBalance} creditos</span>
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all duration-200"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto rounded-xl bg-card border border-border shadow-xl z-50">
              <div className="flex items-center justify-between p-3 border-b border-border">
                <h3 className="text-sm font-semibold text-foreground">Notificacoes</h3>
                <div className="flex items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-primary hover:underline flex items-center gap-1">
                      <CheckCheck className="w-3 h-3" />
                      Ler tudo
                    </button>
                  )}
                  <button onClick={() => setNotifOpen(false)} className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {notifications.length === 0 ? (
                <div className="p-6 text-center">
                  <Bell className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Nenhuma notificacao</p>
                </div>
              ) : (
                <div className="flex flex-col">
                  {notifications.slice(0, 15).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => !n.is_read && markAsRead(n.id)}
                      className={cn(
                        "flex items-start gap-3 p-3 text-left hover:bg-secondary/30 transition-colors border-b border-border last:border-b-0",
                        !n.is_read && "bg-primary/5"
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                          <p className="text-xs font-semibold text-foreground truncate">{n.title}</p>
                        </div>
                        {n.message && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                        )}
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ptBR })}
                        </p>
                      </div>
                      {!n.is_read && (
                        <Check className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-1 hover:text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button className="w-9 h-9 rounded-lg overflow-hidden ring-2 ring-transparent hover:ring-primary/30 transition-all duration-200">
          <div className="w-full h-full bg-gradient-to-br from-primary/80 to-chart-2 flex items-center justify-center text-xs font-bold text-primary-foreground">
            {initials}
          </div>
        </button>
      </div>
    </header>
  );
}
