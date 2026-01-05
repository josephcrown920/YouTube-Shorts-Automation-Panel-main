import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import MusicPage from "@/pages/music";
import NftsPage from "@/pages/nfts";
import MerchPage from "@/pages/merch";
import BtsPage from "@/pages/bts";
import PerksPage from "@/pages/perks";
import PitchPage from "@/pages/pitch";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

function Router() {
  return (
    <Switch>
      <Route path="/" component={MusicPage} />
      <Route path="/music" component={MusicPage} />
      <Route path="/nfts" component={NftsPage} />
      <Route path="/matches" component={PerksPage} />
      <Route path="/merch" component={MerchPage} />
      <Route path="/bts" component={BtsPage} />
      <Route path="/perks" component={PerksPage} />
      <Route path="/pitch" component={PitchPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const style = {
    "--sidebar-width": "260px",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full bg-black overflow-hidden">
            <AppSidebar />
            <main className="flex-1 overflow-y-auto">
              <Router />
            </main>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
