"use client";

import { motion } from "framer-motion";
import { Target, Flame, TrendingUp } from "lucide-react";

interface GoalTrackerProps {
  monthlyGoal: number;
  currentRevenue: number;
  averageTicket: number;
  conversionRate: number;
  meetingsCompleted: number;
  salesClosed: number;
}

export function GoalTracker({
  monthlyGoal = 50000,
  currentRevenue = 32000,
  averageTicket = 2000,
  conversionRate = 20,
  meetingsCompleted = 78,
  salesClosed = 16,
}: GoalTrackerProps) {
  const progressPercentage = Math.min((currentRevenue / monthlyGoal) * 100, 100);
  const salesNeeded = Math.ceil(monthlyGoal / averageTicket);
  const meetingsNeeded = Math.ceil(salesNeeded / (conversionRate / 100));
  const remainingSales = salesNeeded - salesClosed;
  const remainingMeetings = meetingsNeeded - meetingsCompleted;
  const workingDaysLeft = 12;
  const meetingsPerDay = Math.max(Math.ceil(remainingMeetings / workingDaysLeft), 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="glass-card rounded-xl p-6 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-foreground">Meta Mensal</h3>
          <p className="text-sm text-muted-foreground mt-0.5">Fevereiro 2026</p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
          <Target className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-primary">
            R$ {monthlyGoal.toLocaleString("pt-BR")}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Progresso</span>
          <span className="text-sm font-semibold text-foreground">
            R$ {currentRevenue.toLocaleString("pt-BR")} / R$ {monthlyGoal.toLocaleString("pt-BR")}
          </span>
        </div>
        <div className="h-3 bg-secondary rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 0.5 }}
            className="h-full bg-gradient-to-r from-primary to-chart-2 rounded-full relative"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/20 animate-pulse" />
          </motion.div>
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-xs text-muted-foreground">{progressPercentage.toFixed(0)}% concluido</span>
          <span className="text-xs text-muted-foreground">
            Faltam R$ {(monthlyGoal - currentRevenue).toLocaleString("pt-BR")}
          </span>
        </div>
      </div>

      {/* Smart calculations */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <span className="text-xs text-muted-foreground">Vendas necessarias</span>
          <p className="text-xl font-bold text-foreground mt-1">{salesNeeded}</p>
          <span className="text-xs text-muted-foreground">Fechadas: {salesClosed}</span>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <span className="text-xs text-muted-foreground">Reunioes necessarias</span>
          <p className="text-xl font-bold text-foreground mt-1">{meetingsNeeded}</p>
          <span className="text-xs text-muted-foreground">Realizadas: {meetingsCompleted}</span>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <span className="text-xs text-muted-foreground">Taxa conversao</span>
          <p className="text-xl font-bold text-foreground mt-1">{conversionRate}%</p>
          <div className="flex items-center gap-1 mt-0.5">
            <TrendingUp className="w-3 h-3 text-success" />
            <span className="text-xs text-success">+2.3%</span>
          </div>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <span className="text-xs text-muted-foreground">Ticket medio</span>
          <p className="text-xl font-bold text-foreground mt-1">
            R$ {averageTicket.toLocaleString("pt-BR")}
          </p>
          <span className="text-xs text-muted-foreground">por cliente</span>
        </div>
      </div>

      {/* Alert card */}
      {remainingMeetings > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1 }}
          className="p-4 rounded-lg bg-gradient-to-r from-primary/10 to-chart-2/10 border border-primary/20"
        >
          <div className="flex items-center gap-2 mb-1">
            <Flame className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">Ritmo necessario</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Voce precisa fazer{" "}
            <span className="text-primary font-bold">{meetingsPerDay} reunioes por dia</span>
            {" "}para atingir sua meta. Faltam{" "}
            <span className="text-foreground font-semibold">{remainingMeetings} reunioes</span>
            {" "}em {workingDaysLeft} dias uteis.
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}
