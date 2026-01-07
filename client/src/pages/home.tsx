import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Youtube, BarChart3, Zap, Shield, Share2, Settings } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-[#0f0f0f] text-white p-4 font-sans">
      <div className="max-w-3xl mx-auto">
        {/* Header/Branding */}
        <div className="flex items-center justify-between mb-12 pt-8 border-b border-gray-800 pb-6">
          <div className="flex items-center gap-2">
            <div className="bg-red-600 p-2 rounded-lg">
              <Youtube className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">OTM Automation Pro</h1>
          </div>
          <div className="text-xs text-gray-500 font-mono">NBA JOSH | OUT THE MUD RECORDS LTD</div>
        </div>

        {/* Hero Section */}
        <div className="mb-12">
          <h2 className="text-5xl font-black mb-4 uppercase tracking-tighter italic">
            YouTube Shorts <span className="text-red-600">Automation</span>
          </h2>
          <p className="text-gray-400 text-lg max-w-xl">
            Professional-grade automation engine for viral content growth. 
            Engineered for speed, efficiency, and YouTube algorithm dominance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Main Status */}
          <Card className="bg-[#1a1a1a] border-gray-800 shadow-2xl">
            <CardHeader className="flex flex-row items-center gap-2 pb-2">
              <Zap className="w-5 h-5 text-yellow-500 fill-yellow-500" />
              <CardTitle className="text-white text-base">Automation Engine</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Status</span>
                  <span className="text-green-500 font-bold flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                    ACTIVE
                  </span>
                </div>
                <div className="bg-black/40 p-3 rounded border border-gray-800 font-mono text-[10px] text-gray-500">
                  <p>SYSTEM.STARTUP: OK</p>
                  <p>MODULE.VIDEO_PROC: READY</p>
                  <p>MODULE.AI_GEN: ONLINE</p>
                  <p>API.YOUTUBE_V3: CONNECTED</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Workflow */}
          <Card className="bg-[#1a1a1a] border-gray-800 shadow-2xl">
            <CardHeader className="flex flex-row items-center gap-2 pb-2">
              <BarChart3 className="w-5 h-5 text-red-600" />
              <CardTitle className="text-white text-base">Performance Data</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-400">
              <ul className="space-y-2">
                <li className="flex justify-between">
                  <span>Target Format</span>
                  <span className="text-white">9:16 Vertical</span>
                </li>
                <li className="flex justify-between">
                  <span>Max Duration</span>
                  <span className="text-white">60 Seconds</span>
                </li>
                <li className="flex justify-between">
                  <span>AI Model</span>
                  <span className="text-white">GPT-3.5 Turbo</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Operational Flow */}
        <Card className="mb-8 bg-[#1a1a1a] border-gray-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-white text-sm uppercase tracking-widest text-gray-500">System Architecture</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: "Ingestion", desc: "Raw_Videos monitoring" },
                { title: "Processing", desc: "Auto-trim & mastering" },
                { title: "Distribution", desc: "Direct YouTube upload" }
              ].map((step, i) => (
                <div key={i} className="p-4 border border-gray-800 rounded-lg bg-black/20">
                  <div className="text-red-600 font-bold mb-1 text-xs">0{i+1}</div>
                  <div className="text-white font-bold text-sm mb-1">{step.title}</div>
                  <div className="text-gray-500 text-xs">{step.desc}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Mobile Shortcut */}
        <div className="mb-10 flex items-center gap-4 p-4 bg-red-950/20 border border-red-900/30 rounded-xl">
          <div className="bg-red-600/20 p-3 rounded-full">
            <Share2 className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h4 className="text-white font-bold text-sm">Mobile Automation Link</h4>
            <p className="text-gray-500 text-xs">Use the built-in iOS/Android shortcut to share videos directly to OTM Automation Pro.</p>
          </div>
        </div>

        {/* CTA */}
        <div className="flex gap-4">
          <Link href="/automation" className="flex-1">
            <Button size="lg" className="w-full bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-widest h-14 rounded-none border-b-4 border-red-800 active:border-b-0 active:translate-y-1 transition-all">
              Launch Dashboard
            </Button>
          </Link>
          <Button variant="outline" size="icon" className="h-14 w-14 border-gray-800 bg-[#1a1a1a] hover:bg-gray-800 text-gray-400">
            <Settings className="w-6 h-6" />
          </Button>
        </div>
      </div>
    </div>
  );
}
