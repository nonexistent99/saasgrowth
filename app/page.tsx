"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { AppSidebar } from "@/components/app/sidebar";
import { AppHeader } from "@/components/app/header";
import { DashboardSection } from "@/components/app/sections/dashboard";
import { SearchSection } from "@/components/app/sections/search";
import { AgendaSection } from "@/components/app/sections/agenda";
import { MusicLabSection } from "@/components/app/sections/music-lab";
import { ProfileSection } from "@/components/app/sections/profile";
import { SettingsSection } from "@/components/app/sections/settings";
import { BillingSection } from "@/components/app/sections/billing";
import { LeadDetailPanel } from "@/components/app/lead-detail-panel";
import { OnboardingOverlay } from "@/components/app/onboarding-overlay";
import { Loader2 } from "lucide-react";

export type Section =
  | "dashboard"
  | "search"
  | "agenda"
  | "music-lab"
  | "profile"
  | "settings"
  | "billing";

export type Lead = {
  id: string;
  agency_id?: string;
  place_id?: string;
  name: string;
  city: string;
  niche: string;
  phone: string;
  address?: string;
  website?: string;
  has_website: boolean;
  instagram_active: boolean;
  rating: number;
  reviews: number;
  reviews_count?: number;
  score_ia: number;
  opportunity_score?: number;
  status: "new" | "contacted" | "meeting_scheduled" | "proposal_sent" | "closed_won" | "closed_lost" | string;
  script?: string;
  created_at?: string;
  deleted_at?: string | null;
};

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      
      // Se o Supabase não está configurado, mostrar o app em modo demo
      if (!supabase) {
        setAuthenticated(true);
        setLoading(false);
        return;
      }
      
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/auth/login");
        return;
      }
      // Check onboarding status
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .single();
      if (profile && !profile.onboarding_completed) {
        setShowOnboarding(true);
      }
      setAuthenticated(true);
      setLoading(false);
    };
    checkAuth();
  }, [router]);

  if (loading || !authenticated) {
    return (
      <div className="min-h-screen bg-radial-gradient flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case "dashboard":
        return <DashboardSection />;
      case "search":
        return <SearchSection onLeadSelect={setSelectedLead} />;
      case "agenda":
        return <AgendaSection />;
      case "music-lab":
        return <MusicLabSection />;
      case "profile":
        return <ProfileSection />;
      case "settings":
        return <SettingsSection />;
      case "billing":
        return <BillingSection />;
      default:
        return <DashboardSection />;
    }
  };

  return (
    <div className="flex min-h-screen bg-radial-gradient">
      <AppSidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
      />
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ease-out ${
          sidebarCollapsed ? "ml-[72px]" : "ml-[260px]"
        }`}
      >
        <AppHeader activeSection={activeSection} />
        <main className="flex-1 p-6 overflow-auto">
          <AnimatePresence mode="wait">
            <div key={activeSection}>{renderSection()}</div>
          </AnimatePresence>
        </main>
      </div>

      <AnimatePresence>
        {selectedLead && (
          <LeadDetailPanel
            lead={selectedLead}
            onClose={() => setSelectedLead(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showOnboarding && (
          <OnboardingOverlay onComplete={() => setShowOnboarding(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
