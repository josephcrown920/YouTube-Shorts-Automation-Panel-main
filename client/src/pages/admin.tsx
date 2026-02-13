import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, DollarSign, Crown, UserCheck, Loader2 } from "lucide-react";

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  subscriptionStatus: string | null;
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

export default function AdminPage() {
  const { data, isLoading } = useQuery<AdminData>({
    queryKey: ["/api/admin/users"],
    retry: false,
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
                    {!user.isAdmin && !user.hasAccess && (
                      <Badge variant="outline">Free</Badge>
                    )}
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
