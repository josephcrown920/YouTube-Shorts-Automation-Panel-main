import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface SubscriptionStatus {
  isAdmin: boolean;
  subscriptionStatus: string;
  hasAccess: boolean;
  stripeCustomerId: string | null;
}

export function useSubscription() {
  const { data, isLoading } = useQuery<SubscriptionStatus>({
    queryKey: ["/api/subscription/status"],
    retry: false,
    staleTime: 1000 * 60 * 2,
  });

  return {
    isAdmin: data?.isAdmin ?? false,
    subscriptionStatus: data?.subscriptionStatus ?? "inactive",
    hasAccess: data?.hasAccess ?? false,
    isLoading,
  };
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
