import { Switch, Route } from "wouter";
import { Component } from "react";
import type { ReactNode } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || "Unknown error" };
  }
  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-md w-full text-center space-y-4">
            <div className="text-5xl">⚠️</div>
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="text-sm text-muted-foreground">{this.state.message}</p>
            <button
              onClick={() => { this.setState({ hasError: false, message: "" }); window.location.href = "/"; }}
              className="mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Go to Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
import Home from "@/pages/home";
import AutomationPage from "@/pages/automation";
import SettingsPage from "@/pages/settings";
import YouTubeConnectPage from "@/pages/youtube-connect";
import AnalyticsPage from "@/pages/analytics";
import LandingPage from "@/pages/landing";
import SubscribePage from "@/pages/subscribe";
import AdminPage from "@/pages/admin";
import ContactPage from "@/pages/contact";
import PrivacyPage from "@/pages/privacy";
import TermsPage from "@/pages/terms";
import BrandingPage from "@/pages/branding";
import VaultPage from "@/pages/vault";
import StoriesPage from "@/pages/stories";
import ToolsPage from "@/pages/tools";
import OnboardingFlow from "@/pages/onboarding";
import AffiliatePage from "@/pages/affiliate";
import GrowthPage from "@/pages/growth";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AIAssistant } from "@/components/ai-assistant";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { Loader2, Timer } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/automation" component={AutomationPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/youtube" component={YouTubeConnectPage} />
      <Route path="/analytics" component={AnalyticsPage} />
      <Route path="/admin" component={AdminPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/branding" component={BrandingPage} />
      <Route path="/vault" component={VaultPage} />
      <Route path="/stories" component={StoriesPage} />
      <Route path="/tools" component={ToolsPage} />
      <Route path="/affiliate" component={AffiliatePage} />
      <Route path="/growth" component={GrowthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function TrialBanner() {
  const { trialActive, trialEndsAt } = useSubscription();
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!trialActive || !trialEndsAt) return;
    const update = () => {
      const ms = new Date(trialEndsAt).getTime() - Date.now();
      setRemaining(Math.max(0, ms));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [trialActive, trialEndsAt]);

  if (!trialActive || !trialEndsAt) return null;

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  return (
    <div className="bg-primary text-primary-foreground px-4 py-2 flex items-center justify-center gap-3 text-sm" data-testid="trial-banner">
      <Timer className="w-4 h-4" />
      <span className="font-medium">Free Trial</span>
      <span className="font-mono font-bold">{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</span>
      <span className="hidden sm:inline">remaining</span>
    </div>
  );
}

function AuthenticatedApp() {
  const [location] = useLocation();
  const style = {
    "--sidebar-width": "260px",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <AppSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <TrialBanner />
          <main className="flex-1 overflow-y-auto animate-page-enter" key={String(location)}>
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function PublicRoutes() {
  return (
    <Switch>
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/onboarding" component={OnboardingFlow} />
      <Route>{null}</Route>
    </Switch>
  );
}

function useReferralTracking(isAuthenticated: boolean) {
  const [tracked, setTracked] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || tracked) return;

    const referralCode = sessionStorage.getItem("referralCode");
    if (!referralCode) return;

    fetch("/api/referral/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referralCode }),
    })
      .then((res) => {
        if (res.ok) {
          sessionStorage.removeItem("referralCode");
          setTracked(true);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, tracked]);
}

function AppContent() {
  const { isLoading: authLoading, isAuthenticated, user } = useAuth();
  const { hasAccess, isLoading: subLoading } = useSubscription();
  const [location] = useLocation();

  useReferralTracking(isAuthenticated);

  const publicPaths = ["/privacy", "/terms", "/contact", "/onboarding"];
  const isPublicPage = publicPaths.includes(location);

  if (isPublicPage) {
    return <PublicRoutes />;
  }

  if (authLoading || (isAuthenticated && subLoading)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  if (!hasAccess) {
    return <SubscribePage />;
  }

  return (
    <>
      <AuthenticatedApp />
      <AIAssistant />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
