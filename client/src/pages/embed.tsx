import { Loader2 } from "lucide-react";
import AutomationPage from "@/pages/automation";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { useAuroraEmbedBridge } from "@/lib/auroraEmbed";

export default function EmbedPage() {
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const { hasAccess, isLoading: subscriptionLoading } = useSubscription();

  useAuroraEmbedBridge("aurora-youtube-shorts");

  if (authLoading || (isAuthenticated && subscriptionLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <EmbedAccessState />;
  }

  if (!hasAccess) {
    return (
      <EmbedAccessState
        title="An active Shorts subscription is required"
        description="Open the full YouTube Shorts workspace in a new tab to manage access, then return to this embedded control room."
        actionHref="/subscribe"
        actionLabel="Open subscription"
      />
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <AutomationPage />
    </main>
  );
}

function EmbedAccessState({
  title = "Sign in to YouTube Shorts",
  description = "YouTube Shorts keeps its own secure session. Sign in in a new tab, then return to this embedded automation queue.",
  actionHref = "/api/login",
  actionLabel = "Open Shorts sign-in",
}: {
  title?: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6 text-center">
      <div className="max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          YouTube Shorts
        </p>
        <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        <a
          href={actionHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          {actionLabel}
        </a>
      </div>
    </main>
  );
}