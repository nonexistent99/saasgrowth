"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import {
  UserCircle,
  Mail,
  Building2,
  Target,
  DollarSign,
  Percent,
  Save,
  Loader2,
  CheckCircle2,
} from "lucide-react";

export function ProfileSection() {
  const { data: profile, isLoading } = useSWR("/api/profile", fetcher);
  const [name, setName] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [monthlyGoal, setMonthlyGoal] = useState("");
  const [avgTicket, setAvgTicket] = useState("");
  const [conversionRate, setConversionRate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name || "");
      setAgencyName(profile.agencies?.name || "");
      setMonthlyGoal(String(profile.agencies?.monthly_goal || 10000));
      setAvgTicket(String(profile.agencies?.avg_ticket || 1500));
      setConversionRate(String(Number(profile.agencies?.conversion_rate || 0.3) * 100));
    }
  }, [profile]);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: name,
        agency_name: agencyName,
        monthly_goal: Number(monthlyGoal),
        avg_ticket: Number(avgTicket),
        conversion_rate: Number(conversionRate) / 100,
      }),
    });
    mutate("/api/profile");
    mutate("/api/dashboard");
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto flex flex-col gap-6"
    >
      {/* Avatar */}
      <div className="glass-card rounded-xl p-6 flex flex-col items-center gap-4">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/80 to-chart-2 flex items-center justify-center">
          <span className="text-2xl font-bold text-primary-foreground">
            {name ? name.charAt(0).toUpperCase() : "U"}
          </span>
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-foreground">{name || "Usuario"}</h3>
          <p className="text-sm text-muted-foreground">{profile?.email}</p>
          <p className="text-xs text-primary mt-1">{agencyName}</p>
        </div>
      </div>

      {/* Personal info */}
      <div className="glass-card rounded-xl p-6">
        <h3 className="text-base font-semibold text-foreground mb-5">
          Informacoes Pessoais
        </h3>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Nome completo</label>
            <div className="relative">
              <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="email" value={profile?.email || ""} disabled className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-muted-foreground cursor-not-allowed transition-all" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Nome da agencia</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="text" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all" />
            </div>
          </div>
        </div>
      </div>

      {/* Business settings */}
      <div className="glass-card rounded-xl p-6">
        <h3 className="text-base font-semibold text-foreground mb-5">
          Configuracoes de Meta
        </h3>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Meta mensal (R$)</label>
              <div className="relative">
                <Target className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="number" value={monthlyGoal} onChange={(e) => setMonthlyGoal(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Ticket medio (R$)</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="number" value={avgTicket} onChange={(e) => setAvgTicket(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Taxa conversao (%)</label>
              <div className="relative">
                <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="number" value={conversionRate} onChange={(e) => setConversionRate(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all" />
              </div>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="self-end h-10 px-6 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : saved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Salvo!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Salvar Alteracoes
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
