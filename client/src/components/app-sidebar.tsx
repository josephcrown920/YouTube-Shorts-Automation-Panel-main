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
} from "@/components/ui/sidebar";
import { LayoutDashboard, Zap, Youtube, BarChart3, Settings, Shield } from "lucide-react";
import { Link, useLocation } from "wouter";

const menuItems = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Automation", icon: Zap, url: "/automation" },
  { title: "YouTube Connect", icon: Youtube, url: "#" },
  { title: "Analytics", icon: BarChart3, url: "#" },
];

const secondaryItems = [
  { title: "Settings", icon: Settings, url: "#" },
  { title: "Security", icon: Shield, url: "#" },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar className="border-r border-gray-800 bg-[#0a0a0a]">
      <SidebarHeader className="p-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="bg-red-600 p-1.5 rounded">
            <Youtube className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">OTM PRO</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-gray-500 px-4 mb-2 text-[10px] uppercase tracking-widest font-bold">Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} className="flex items-center gap-3 px-4 py-2 text-gray-400 hover:text-white transition-colors">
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
          <SidebarGroupLabel className="text-gray-500 px-4 mb-2 text-[10px] uppercase tracking-widest font-bold">System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {secondaryItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link href={item.url} className="flex items-center gap-3 px-4 py-2 text-gray-400 hover:text-white transition-colors">
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
