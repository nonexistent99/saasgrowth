"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Phone,
  MapPin,
  Loader2,
  Star,
} from "lucide-react";

interface Meeting {
  id: string;
  lead_id: string;
  scheduled_at: string;
  status: string;
  notes: string;
  company_name?: string;
  phone?: string;
  rating?: number;
  photo_url?: string;
  script?: string;
  leads?: { name: string; niche: string; phone: string } | null;
}

const statusConfig: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  scheduled: { icon: Clock, color: "text-chart-2", bg: "bg-chart-2/10", label: "Agendada" },
  completed: { icon: CheckCircle2, color: "text-success", bg: "bg-success/10", label: "Concluida" },
  no_show: { icon: XCircle, color: "text-destructive", bg: "bg-destructive/10", label: "Nao atendeu" },
  cancelled: { icon: RefreshCw, color: "text-warning", bg: "bg-warning/10", label: "Cancelada" },
};

const daysOfWeek = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];
const monthNames = ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export function AgendaSection() {
  const now = new Date();
  const [currentDate, setCurrentDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i);

  // Fetch meetings for selected date
  const { data: meetings, isLoading } = useSWR<Meeting[]>(
    `/api/meetings?date=${selectedDate}`,
    fetcher
  );

  // Fetch all meetings for month to show dots on calendar
  const monthStart = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const monthEnd = `${year}-${String(month + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;
  const { data: monthMeetings } = useSWR<Meeting[]>(
    `/api/meetings?date_start=${monthStart}&date_end=${monthEnd}`,
    fetcher
  );

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const formatDateKey = (day: number) => {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  const meetingsByDate = (monthMeetings || []).reduce<Record<string, number>>((acc, m) => {
    const d = m.scheduled_at.slice(0, 10);
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});

  const handleUpdateStatus = async (meetingId: string, status: string) => {
    await fetch(`/api/meetings/${meetingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    mutate(`/api/meetings?date=${selectedDate}`);
    mutate("/api/dashboard");
  };

  const selectedMeetings = meetings || [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col lg:flex-row gap-6"
    >
      {/* Calendar */}
      <div className="lg:flex-1">
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-semibold text-foreground">
              {monthNames[month]} {year}
            </h3>
            <div className="flex items-center gap-1">
              <button onClick={prevMonth} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={nextMonth} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {daysOfWeek.map((day) => (
              <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {emptyDays.map((_, i) => <div key={`empty-${i}`} className="aspect-square" />)}
            {days.map((day) => {
              const dateKey = formatDateKey(day);
              const meetingCount = meetingsByDate[dateKey] || 0;
              const isSelected = dateKey === selectedDate;
              const isToday = dateKey === todayStr;

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(dateKey)}
                  className={cn(
                    "aspect-square rounded-lg flex flex-col items-center justify-center text-sm transition-all duration-200 relative",
                    isSelected ? "bg-primary text-primary-foreground font-semibold"
                      : isToday ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground hover:bg-secondary"
                  )}
                >
                  {day}
                  {meetingCount > 0 && (
                    <div className="flex gap-0.5 mt-0.5">
                      {Array.from({ length: Math.min(meetingCount, 3) }).map((_, i) => (
                        <div key={i} className={cn("w-1 h-1 rounded-full", isSelected ? "bg-primary-foreground" : "bg-primary")} />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected day meetings */}
      <div className="lg:w-[400px]">
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {selectedDate === todayStr ? "Hoje" : new Date(selectedDate + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric" })}
              </h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {selectedMeetings.length} reunioes
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {isLoading && (
              <div className="py-10 text-center">
                <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
              </div>
            )}
            <AnimatePresence mode="wait">
              {!isLoading && selectedMeetings.length > 0 ? (
                selectedMeetings.map((meeting, index) => {
                  const status = statusConfig[meeting.status] || statusConfig.scheduled;
                  const StatusIcon = status.icon;
                  const time = new Date(meeting.scheduled_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

                  return (
                    <motion.div
                      key={meeting.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      className="p-3 rounded-lg bg-secondary/30 border border-border hover:border-primary/20 transition-all group"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {meeting.company_name || meeting.leads?.name || "Lead"}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{meeting.leads?.niche}</span>
                            {meeting.rating && (
                              <span className="text-xs text-warning flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-warning" />
                                {meeting.rating}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {time}
                            </span>
                          </div>
                        </div>
                        <div className={cn("flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium", status.bg, status.color)}>
                          <StatusIcon className="w-3 h-3" />
                          {status.label}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        {(meeting.phone || meeting.leads?.phone) && (
                          <a href={`tel:${meeting.phone || meeting.leads?.phone}`} className="h-7 px-2.5 rounded-md bg-primary/10 text-primary text-xs hover:bg-primary/20 transition-colors flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            Ligar
                          </a>
                        )}
                        {meeting.status === "scheduled" && (
                          <button
                            onClick={() => handleUpdateStatus(meeting.id, "completed")}
                            className="h-7 px-2.5 rounded-md bg-success/10 text-success text-xs hover:bg-success/20 transition-colors flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Concluir
                          </button>
                        )}
                        {meeting.status === "scheduled" && (
                          <button
                            onClick={() => handleUpdateStatus(meeting.id, "no_show")}
                            className="h-7 px-2.5 rounded-md bg-destructive/10 text-destructive text-xs hover:bg-destructive/20 transition-colors flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            No show
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              ) : !isLoading ? (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-10 text-center">
                  <MapPin className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Nenhuma reuniao neste dia</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
