"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Moon,
  Globe,
  Shield,
  Key,
  Smartphone,
} from "lucide-react";
import { cn } from "@/lib/utils";

function Toggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        "relative w-11 h-6 rounded-full transition-colors duration-200",
        enabled ? "bg-primary" : "bg-secondary"
      )}
      role="switch"
      aria-checked={enabled}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-foreground transition-transform duration-200",
          enabled ? "translate-x-5" : "translate-x-0"
        )}
      />
    </button>
  );
}

export function SettingsSection() {
  const [notifications, setNotifications] = useState(true);
  const [emailDigest, setEmailDigest] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [twoFactor, setTwoFactor] = useState(false);
  const [language, setLanguage] = useState("pt-BR");

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto flex flex-col gap-6"
    >
      {/* Notifications */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Bell className="w-5 h-5 text-primary" />
          <h3 className="text-base font-semibold text-foreground">Notificacoes</h3>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Push Notifications</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Receba alertas de novos leads e reunioes
              </p>
            </div>
            <Toggle enabled={notifications} onToggle={() => setNotifications(!notifications)} />
          </div>
          <div className="h-px bg-border" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Resumo por E-mail</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Relatorio diario com seus resultados
              </p>
            </div>
            <Toggle enabled={emailDigest} onToggle={() => setEmailDigest(!emailDigest)} />
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Moon className="w-5 h-5 text-primary" />
          <h3 className="text-base font-semibold text-foreground">Aparencia</h3>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Modo Escuro</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ativar tema escuro na interface
            </p>
          </div>
          <Toggle enabled={darkMode} onToggle={() => setDarkMode(!darkMode)} />
        </div>
      </div>

      {/* Language */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Globe className="w-5 h-5 text-primary" />
          <h3 className="text-base font-semibold text-foreground">Idioma</h3>
        </div>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="w-full h-10 px-3 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
        >
          <option value="pt-BR">Portugues (Brasil)</option>
          <option value="en-US">English (US)</option>
          <option value="es">Espanol</option>
        </select>
      </div>

      {/* Security */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Shield className="w-5 h-5 text-primary" />
          <h3 className="text-base font-semibold text-foreground">Seguranca</h3>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">Autenticacao em 2 fatores</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Protecao adicional para sua conta
                </p>
              </div>
            </div>
            <Toggle enabled={twoFactor} onToggle={() => setTwoFactor(!twoFactor)} />
          </div>
          <div className="h-px bg-border" />
          <button className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <Key className="w-4 h-4" />
            Alterar Senha
          </button>
        </div>
      </div>
    </motion.div>
  );
}
