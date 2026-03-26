import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, DollarSign, Crown, UserCheck, Loader2, Layers, CheckCircle2, Copy, Globe, Share2, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  subscriptionStatus: string | null;
  storiesAddon: boolean | null;
  storiesAddonStatus: string | null;
  isAdmin: boolean;
  hasAccess: boolean;
  createdAt: string | null;
}

interface AdminData {
  users: AdminUser[];
  stats: {
    totalUsers: number;
    activeSubscribers: number;
    monthlyRevenue: number;
    adminCount: number;
  };
}

interface OAuthInfo {
  homepageUrl: string;
  authorizedJsOrigin: string;
  authorizedRedirectUri: string;
}

interface ReferralStat {
  referrerId: string;
  email: string;
  name: string;
  totalReferrals: number;
  convertedReferrals: number;
}

interface AdminReferralData {
  totalReferrals: number;
  convertedReferrals: number;
  referrerStats: ReferralStat[];
}

export default function AdminPage() {
  const { toast } = useToast();
  const { data, isLoading } = useQuery<AdminData>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const { data: oauthInfo } = useQuery<OAuthInfo>({
    queryKey: ["/api/config/oauth-info"],
    retry: false,
  });

  const { data: referralData } = useQuery<AdminReferralData>({
    queryKey: ["/api/admin/referrals"],
    retry: false,
  });

  function copyToClipboard(value: string, label: string) {
    navigator.clipboard.writeText(value).then(() => {
      toast({ title: `Copied ${label}` });
    });
  }


  const activateUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", "/api/admin/activate-user", { userId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "User subscription activated" });
    },
  });

  const activateStoriesMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", "/api/admin/activate-stories", { userId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Stories add-on activated" });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const stats = data?.stats;
  const usersList = data?.users || [];

  return (
    <div className="min-h-screen w-full p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Crown className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-admin-title">Admin Dashboard</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Users className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-users">{stats?.totalUsers || 0}</p>
                  <p className="text-xs text-muted-foreground">Total Users</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <UserCheck className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-active-subs">{stats?.activeSubscribers || 0}</p>
                  <p className="text-xs text-muted-foreground">Active Subscribers</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <DollarSign className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-revenue">${stats?.monthlyRevenue || 0}</p>
                  <p className="text-xs text-muted-foreground">Monthly Revenue</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Crown className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-admin-count">{stats?.adminCount || 0}</p>
                  <p className="text-xs text-muted-foreground">Admins</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <CardTitle className="text-base">Google Cloud Console OAuth URLs</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">
              Copy these URLs into your Google Cloud Console OAuth 2.0 client settings to enable Google login on your custom domain.
            </p>
            <div className="space-y-3">
              {[
                { label: "Homepage URL", key: "homepageUrl" as keyof OAuthInfo },
                { label: "Authorized JavaScript Origin", key: "authorizedJsOrigin" as keyof OAuthInfo },
                { label: "Authorized Redirect URI", key: "authorizedRedirectUri" as keyof OAuthInfo },
              ].map(({ label, key }) => (
                <div key={key} className="flex items-center gap-2 p-2 rounded-md bg-secondary/30">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                    <p className="text-sm font-mono truncate" data-testid={`text-oauth-${key}`}>
                      {oauthInfo ? oauthInfo[key] : "Loading..."}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="shrink-0"
                    disabled={!oauthInfo}
                    onClick={() => oauthInfo && copyToClipboard(oauthInfo[key], label)}
                    data-testid={`button-copy-${key}`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {referralData && (referralData.totalReferrals > 0 || referralData.referrerStats.length > 0) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                Referral Program
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-secondary/30 rounded-md p-3 text-center">
                  <p className="text-2xl font-bold" data-testid="text-total-referrals-admin">{referralData.totalReferrals}</p>
                  <p className="text-xs text-muted-foreground">Total Referrals</p>
                </div>
                <div className="bg-secondary/30 rounded-md p-3 text-center">
                  <p className="text-2xl font-bold" data-testid="text-converted-referrals-admin">{referralData.convertedReferrals}</p>
                  <p className="text-xs text-muted-foreground">Converted to Paid</p>
                </div>
              </div>
              {referralData.referrerStats.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">Top Referrers</p>
                  {referralData.referrerStats.slice(0, 5).map((stat) => (
                    <div key={stat.referrerId} className="flex items-center justify-between p-2 rounded-md bg-secondary/20" data-testid={`row-referrer-${stat.referrerId}`}>
                      <div>
                        <p className="text-sm font-medium">{stat.name || "Unknown"}</p>
                        <p className="text-xs text-muted-foreground">{stat.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{stat.totalReferrals}</p>
                        <p className="text-xs text-muted-foreground">{stat.convertedReferrals} converted</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {usersList.map((user) => (
                <div key={user.id} className="flex items-center gap-3 p-3 rounded-md bg-secondary/30" data-testid={`row-user-${user.id}`}>
                  <Avatar className="w-9 h-9">
                    <AvatarImage src={user.profileImageUrl ?? undefined} />
                    <AvatarFallback className="text-xs">
                      {user.firstName?.[0] || user.email?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {[user.firstName, user.lastName].filter(Boolean).join(" ") || "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{user.email || "No email"}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {user.isAdmin && (
                      <Badge variant="default">Admin</Badge>
                    )}
                    {!user.isAdmin && user.hasAccess && (
                      <Badge variant="secondary">Subscribed</Badge>
                    )}
                    {!user.isAdmin && !user.hasAccess && user.subscriptionStatus === "pending_crypto" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => activateUserMutation.mutate(user.id)}
                        disabled={activateUserMutation.isPending}
                        data-testid={`button-activate-user-${user.id}`}
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Activate
                      </Button>
                    )}
                    {!user.isAdmin && !user.hasAccess && user.subscriptionStatus !== "pending_crypto" && (
                      <Badge variant="outline">Free</Badge>
                    )}
                    {user.storiesAddon ? (
                      <Badge variant="secondary" className="gap-1">
                        <Layers className="w-3 h-3" />
                        Stories
                      </Badge>
                    ) : user.storiesAddonStatus === "pending_crypto" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => activateStoriesMutation.mutate(user.id)}
                        disabled={activateStoriesMutation.isPending}
                        data-testid={`button-activate-stories-${user.id}`}
                      >
                        <Layers className="w-3 h-3 mr-1" />
                        Activate Stories
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
              {usersList.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No users yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
