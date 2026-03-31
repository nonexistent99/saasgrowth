"use client";

import { motion } from "framer-motion";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { GlassMetricCard } from "@/components/app/glass-metric-card";
import { GoalTracker } from "@/components/app/goal-tracker";
import { PerformanceChart } from "@/components/app/performance-chart";
import { RecentActivity } from "@/components/app/recent-activity";
import {
  DollarSign,
  Users,
  CalendarCheck,
  TrendingUp,
  Loader2,
  Lightbulb,
  UserPlus,
  Target,
  Briefcase,
  Cpu,
  ArrowUpRight,
  CalendarDays,
  Phone,
  Coins,
} from "lucide-react";

export function DashboardSection() {
  const { data, isLoading } = useSWR("/api/dashboard", fetcher, {
    refreshInterval: 30000,
  });
  const { data: creditData } = useSWR("/api/billing/credits", fetcher, { refreshInterval: 30000 });

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const m = data.metrics;
  const insights = data.insights;
  const performance = data.performance;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col gap-6"
    >
      {/* Smart Insights */}
      {insights && (
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5 text-warning" />
            <h3 className="text-base font-semibold text-foreground">
              Insights Inteligentes
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Insight 1: New leads without contact */}
            <div className="flex items-start gap-3 p-3 rounded-lg bg-chart-2/5 border border-chart-2/10">
              <UserPlus className="w-5 h-5 text-chart-2 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-foreground font-medium">
                  {insights.newLeadsCount > 0
                    ? `${insights.newLeadsCount} leads sem contato`
                    : "Todos os leads contatados"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {insights.newLeadsCount > 0
                    ? "Entre em contato para converter."
                    : "Continue buscando novos leads."}
                </p>
              </div>
            </div>

            {/* Insight 2: Meetings + Daily target */}
            <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
              <Target className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-foreground font-medium">
                  {insights.meetingsNeeded > 0
                    ? `${insights.meetingsNeeded} reunioes para a meta`
                    : "Meta atingida!"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {performance?.dailyMeetingsRequired > 0
                    ? `${performance.dailyMeetingsRequired} reunioes/dia necessarias`
                    : "Continue fechando negocios."}
                </p>
              </div>
            </div>

            {/* Insight 3: Top niche */}
            <div className="flex items-start gap-3 p-3 rounded-lg bg-warning/5 border border-warning/10">
              <Briefcase className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-foreground font-medium">
                  {insights.topNiche !== "N/A"
                    ? `Nicho principal: "${insights.topNiche}"`
                    : "Busque leads para descobrir seu nicho."}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {insights.topNiche !== "N/A"
                    ? "Considere especializar-se neste segmento."
                    : "Use a busca para prospectar."}
                </p>
              </div>
            </div>
          </div>

          {/* Strategic performance row */}
          {performance && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border border-border">
                <ArrowUpRight className="w-4 h-4 text-chart-1 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Receita projetada</p>
                  <p className="text-sm font-semibold text-foreground">
                    R$ {(performance.projectedRevenue ?? 0).toLocaleString("pt-BR")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border border-border">
                <CalendarDays className="w-4 h-4 text-chart-2 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Reunioes/dia</p>
                  <p className="text-sm font-semibold text-foreground">
                    {performance.dailyMeetingsRequired ?? 0}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border border-border">
                <Phone className="w-4 h-4 text-chart-3 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Contatos/dia</p>
                  <p className="text-sm font-semibold text-foreground">
                    {performance.dailyContactsRequired ?? 0}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border border-border">
                <Cpu className="w-4 h-4 text-chart-4 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">IA usada</p>
                  <p className="text-sm font-semibold text-foreground">
                    {insights.aiCreditsUsed}/{insights.aiCreditsLimit}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Metric cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <GlassMetricCard
          title="Receita do Mes"
          value={`R$ ${m.revenue.toLocaleString("pt-BR")}`}
          icon={DollarSign}
          delay={0}
          accent
        />
        <GlassMetricCard
          title="Reunioes"
          value={String(m.meetingsCount)}
          icon={CalendarCheck}
          delay={1}
        />
        <GlassMetricCard
          title="Vendas Fechadas"
          value={String(m.salesClosed)}
          icon={TrendingUp}
          delay={2}
        />
        <GlassMetricCard
          title="Leads Ativos"
          value={String(m.leadsCount)}
          icon={Users}
          delay={3}
        />
        <GlassMetricCard
          title="Creditos"
          value={String(creditData?.balance ?? 0)}
          icon={Coins}
          delay={4}
        />
      </div>

      {/* Goal tracker + Performance chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GoalTracker
          monthlyGoal={m.monthlyGoal}
          currentRevenue={m.revenue}
          averageTicket={m.avgTicket}
          conversionRate={m.conversionRate}
          meetingsCompleted={m.meetingsCount}
          salesClosed={m.salesClosed}
        />
        <PerformanceChart history={data.history} />
      </div>

      {/* Recent activity */}
      <RecentActivity leads={data.recentLeads} deals={data.recentDeals} />
    </motion.div>
  );
}
