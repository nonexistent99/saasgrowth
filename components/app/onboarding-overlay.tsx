"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Brain, CalendarDays, Target, ArrowRight, X, CheckCircle2 } from "lucide-react";

interface OnboardingOverlayProps {
  onComplete: () => void;
}

const steps = [
  {
    icon: Search,
    title: "Busque Leads",
    description: "Digite uma cidade e nicho para encontrar empresas locais com oportunidades de marketing. Resultados reais do Google Places.",
    color: "text-chart-2",
    bg: "bg-chart-2/10",
  },
  {
    icon: Brain,
    title: "Analise com IA",
    description: "Clique em 'Analisar Empresa' para obter score de oportunidade, fraquezas de marketing, script de ligacao e melhor horario de contato.",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: CalendarDays,
    title: "Agende Reunioes",
    description: "Use a agenda para organizar reunioes com seus leads. Acompanhe status, horarios e dados da empresa em um so lugar.",
    color: "text-warning",
    bg: "bg-warning/10",
  },
  {
    icon: Target,
    title: "Feche Negocios",
    description: "Mova leads pelo pipeline, feche vendas e acompanhe sua receita e metas no dashboard com metricas reais.",
    color: "text-success",
    bg: "bg-success/10",
  },
];

export function OnboardingOverlay({ onComplete }: OnboardingOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = async () => {
    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onboarding_completed: true }),
      });
    } catch {
      // Best effort
    }
    onComplete();
  };

  const step = steps[currentStep];
  const Icon = step.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />

      {/* Content */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-md mx-4 glass-card rounded-2xl p-8 shadow-2xl"
      >
        {/* Close button */}
        <button
          onClick={handleComplete}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-6">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                i <= currentStep ? "bg-primary" : "bg-secondary"
              }`}
            />
          ))}
        </div>

        {/* Step content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center text-center"
          >
            <div className={`w-16 h-16 rounded-2xl ${step.bg} flex items-center justify-center mb-5`}>
              <Icon className={`w-8 h-8 ${step.color}`} />
            </div>

            <h2 className="text-xl font-bold text-foreground mb-2">
              {step.title}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              {step.description}
            </p>

            <p className="text-xs text-muted-foreground mb-4">
              Passo {currentStep + 1} de {steps.length}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {currentStep > 0 && (
            <button
              onClick={() => setCurrentStep(currentStep - 1)}
              className="flex-1 h-10 rounded-lg bg-secondary text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors"
            >
              Voltar
            </button>
          )}
          <button
            onClick={handleNext}
            className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
          >
            {currentStep === steps.length - 1 ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Comecar
              </>
            ) : (
              <>
                Proximo
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
