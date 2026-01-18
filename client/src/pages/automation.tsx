import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Play, CheckCircle2, AlertCircle, Clock, Search, Filter } from "lucide-react";
import { Short } from "@shared/schema";
import { Input } from "@/components/ui/input";

export default function AutomationPage() {
  const { data: shorts, isLoading } = useQuery<Short[]>({
    queryKey: ["/api/shorts"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Zap className="w-12 h-12 text-red-600 animate-pulse" />
          <p className="text-gray-400 font-mono text-sm uppercase tracking-widest">Initialising Automation Engine...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter mb-1">Automation Queue</h1>
          <p className="text-gray-500 text-sm">NBA JOSH | OTM RECORDS AUTOMATION CENTRE</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <Input 
              placeholder="Search Queue..." 
              className="bg-[#1a1a1a] border-gray-800 pl-10 h-10 w-64 focus-visible:ring-red-600"
            />
          </div>
          <Button variant="outline" className="border-gray-800 bg-[#1a1a1a] hover:bg-gray-800 gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </Button>
          <Button className="bg-red-600 hover:bg-red-700 font-bold uppercase tracking-widest px-6">
            Force Sync
          </Button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Active Jobs", value: "0", icon: Zap, color: "text-yellow-500" },
          { label: "Completed Today", value: "1", icon: CheckCircle2, color: "text-green-500" },
          { label: "Failed", value: "0", icon: AlertCircle, color: "text-red-500" },
          { label: "Queue Capacity", value: "99%", icon: Clock, color: "text-blue-500" },
        ].map((stat, i) => (
          <Card key={i} className="bg-[#1a1a1a] border-gray-800 shadow-xl">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-500 text-xs font-bold uppercase tracking-widest">{stat.label}</span>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="text-2xl font-black text-white">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Queue */}
      <Card className="bg-[#1a1a1a] border-gray-800 shadow-2xl overflow-hidden">
        <CardHeader className="border-b border-gray-800 px-6 py-4">
          <CardTitle className="text-sm uppercase tracking-widest text-gray-400 flex items-center gap-2">
            <Play className="w-4 h-4" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800 bg-black/20">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Video Content</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Views</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Platform ID</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Timeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {shorts?.map((short) => (
                  <tr key={short.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-white font-bold text-sm mb-0.5">{short.title}</span>
                        <span className="text-gray-500 text-xs font-mono">{short.filename}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                        short.status === "uploaded" 
                          ? "bg-green-500/10 text-green-500 border border-green-500/20" 
                          : "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                      }`}>
                        {short.status}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-white font-mono text-sm">{short.views?.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-red-600 font-mono text-xs hover:underline cursor-pointer">
                        {short.youtubeId || "Pending..."}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-gray-500 text-xs">
                        {new Date(short.uploadTime!).toLocaleDateString()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(!shorts || shorts.length === 0) && (
            <div className="py-20 flex flex-col items-center justify-center text-gray-600">
              <Zap className="w-12 h-12 mb-4 opacity-10" />
              <p className="text-sm font-mono uppercase tracking-[0.2em]">Queue is empty - engine on standby</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Footer System Info */}
      <div className="mt-8 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-gray-600">
        <div className="flex items-center gap-4">
          <span>Server Time: {new Date().toLocaleTimeString()}</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
            Node Cluster Healthy
          </span>
        </div>
        <div>
          © 2026 OTM RECORDS LTD | AUTOMATION DIVISION
        </div>
      </div>
    </div>
  );
}
