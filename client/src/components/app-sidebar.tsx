import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Music, Ticket, ShoppingBag, Camera, Star, Home, Send } from "lucide-react";
import { Link, useLocation } from "wouter";

const items = [
  { title: "Home", url: "/", icon: Home },
  { title: "Music", url: "/music", icon: Music },
  { title: "NFT Drops", url: "/nfts", icon: Ticket },
  { title: "Live Matches", url: "/matches", icon: Star },
  { title: "Merch", url: "/merch", icon: ShoppingBag },
  { title: "BTS", url: "/bts", icon: Camera },
  { title: "Perks", url: "/perks", icon: Star },
  { title: "AI Pitcher", url: "/pitch", icon: Send },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar className="border-r border-white/10 bg-black/95">
      <SidebarContent>
        <div className="flex flex-col items-center py-8">
          <div className="h-20 w-20 rounded-full bg-primary/20 p-1 ring-2 ring-primary">
            <div className="h-full w-full rounded-full bg-primary flex items-center justify-center text-white font-black text-2xl tracking-tighter">
              OTM
            </div>
          </div>
          <h2 className="mt-4 text-lg font-bold text-white tracking-tight uppercase">NBA Josh</h2>
          <p className="text-[10px] text-primary font-bold uppercase tracking-[0.2em]">Out The Mud Records LTD</p>
        </div>
        <SidebarGroup>
          <SidebarGroupLabel className="text-white/40">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    className="hover:bg-white/5 text-white/70 hover:text-white transition-colors"
                  >
                    <Link href={item.url} className="flex items-center gap-3">
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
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
