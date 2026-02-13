import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface SubscriptionStatus {
  isAdmin: boolean;
  subscriptionStatus: string;
  hasAccess: boolean;
  stripeCustomerId: string | null;
  trialActive: boolean;
  trialEndsAt: string | null;
  trialExpired: boolean;
  trialRemainingMs: number;
  trialStartedAt: string | null;
  storiesAddon?: boolean;
  storiesAddonStatus?: string;
}

export function useSubscription() {
  const { data, isLoading } = useQuery<SubscriptionStatus>({
    queryKey: ["/api/subscription/status"],
    retry: false,
    staleTime: 1000 * 10,
    refetchInterval: (query) => {
      const d = query.state.data as SubscriptionStatus | undefined;
      if (d?.trialActive) return 1000;
      return 1000 * 60 * 2;
    },
  });

  return {
    isAdmin: data?.isAdmin ?? false,
    subscriptionStatus: data?.subscriptionStatus ?? "inactive",
    hasAccess: data?.hasAccess ?? false,
    trialActive: data?.trialActive ?? false,
    trialEndsAt: data?.trialEndsAt ?? null,
    trialExpired: data?.trialExpired ?? false,
    trialRemainingMs: data?.trialRemainingMs ?? 0,
    trialStartedAt: data?.trialStartedAt ?? null,
    storiesAddon: data?.storiesAddon ?? false,
    storiesAddonStatus: data?.storiesAddonStatus ?? "inactive",
    isLoading,
  };
}

export async function startTrial(): Promise<{ trialActive: boolean; trialEndsAt: string; trialRemainingMs: number }> {
  const res = await apiRequest("POST", "/api/subscription/start-trial");
  const data = await res.json();
  queryClient.invalidateQueries({ queryKey: ["/api/subscription/status"] });
  return data;
}

export async function createCheckout(): Promise<string> {
  const res = await apiRequest("POST", "/api/subscription/create-checkout");
  const data = await res.json();
  return data.url;
}

export async function openPortal(): Promise<string> {
  const res = await apiRequest("POST", "/api/subscription/portal");
  const data = await res.json();
  return data.url;
}
