import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Zap, Youtube, BarChart3, Settings, LogOut, Crown, Mail, Shield, FileText, Palette, FolderOpen, Layers, Wrench, DollarSign, TrendingUp } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const menuItems = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Automation", icon: Zap, url: "/automation" },
  { title: "YouTube Connect", icon: Youtube, url: "/youtube" },
  { title: "Video Vault", icon: FolderOpen, url: "/vault" },
  { title: "Stories Hub", icon: Layers, url: "/stories" },
  { title: "Tools", icon: Wrench, url: "/tools" },
  { title: "Channel Branding", icon: Palette, url: "/branding" },
  { title: "Analytics", icon: BarChart3, url: "/analytics" },
  { title: "Growth Hub", icon: TrendingUp, url: "/growth" },
];

const secondaryItems = [
  { title: "Settings", icon: Settings, url: "/settings" },
  { title: "Contact Us", icon: Mail, url: "/contact" },
  { title: "Privacy Policy", icon: Shield, url: "/privacy" },
  { title: "Terms of Service", icon: FileText, url: "/terms" },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { isAdmin } = useSubscription();

  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email ?? "User";

  const initials = user?.firstName
    ? `${user.firstName[0]}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "U";

  return (
    <Sidebar className="border-r border-border">
      <SidebarHeader className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-md">
            <Youtube className="w-5 h-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-[11px] leading-tight">YouTube Shorts Automation for Creators</span>
            <span className="text-[8px] text-muted-foreground/30 tracking-wide">by NBA Josh</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-4 mb-2 text-[10px] uppercase tracking-widest font-bold">Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} className="flex items-center gap-3 px-4 py-2">
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel className="px-4 mb-2 text-[10px] uppercase tracking-widest font-bold">System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {secondaryItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} className="flex items-center gap-3 px-4 py-2">
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {isAdmin && (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={location === "/affiliate"}>
                      <Link href="/affiliate" className="flex items-center gap-3 px-4 py-2">
                        <DollarSign className="w-5 h-5" />
                        <span className="font-medium">Earn</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={location === "/admin"}>
                      <Link href="/admin" className="flex items-center gap-3 px-4 py-2">
                        <Crown className="w-5 h-5" />
                        <span className="font-medium">Admin</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 border-t border-border">
        <div className="flex items-center gap-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={user?.profileImageUrl ?? undefined} alt={displayName} />
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate" data-testid="text-username">{displayName}</p>
              {isAdmin && <Badge variant="default" className="text-[10px] px-1.5 py-0">Admin</Badge>}
            </div>
            {user?.email && (
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            )}
          </div>
          <a href="/api/logout">
            <Button size="icon" variant="ghost" data-testid="button-logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </a>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
