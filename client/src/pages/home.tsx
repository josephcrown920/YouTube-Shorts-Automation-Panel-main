import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Youtube, BarChart3, Zap, Share2, Settings, Upload, FolderOpen, Smartphone } from "lucide-react";
import { Link } from "wouter";
import { AIGreeting } from "@/components/ai-greeting";
import { useState } from "react";
import { VideoDropZone } from "@/components/video-drop-zone";

export default function Home() {
  const [quickUpload, setQuickUpload] = useState<"queue" | "vault" | null>(null);

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 font-sans">
      <div className="max-w-3xl mx-auto">
        <AIGreeting />
        <div className="flex items-center justify-between mb-12 pt-8 border-b border-border pb-6 flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-2 rounded-md">
              <Youtube className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">YouTube Shorts Automation for Creators</h1>
          </div>
          <div className="text-xs text-muted-foreground font-mono">YouTube Shorts Automation for Creators</div>
        </div>

        <div className="mb-12">
          <h2 className="text-5xl font-black mb-4 uppercase tracking-tighter italic">
            YouTube Shorts <span className="text-primary">Automation</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl">
            Professional-grade automation engine for viral content growth.
            Engineered for speed, efficiency, and YouTube algorithm dominance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center gap-2 pb-2">
              <Zap className="w-5 h-5 text-primary fill-primary" />
              <CardTitle className="text-base">Automation Engine</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <span className="text-green-600 font-bold flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
                    ACTIVE
                  </span>
                </div>
                <div className="bg-muted p-3 rounded-md border border-border font-mono text-[10px] text-muted-foreground">
                  <p>SYSTEM.STARTUP: OK</p>
                  <p>MODULE.VIDEO_PROC: READY</p>
                  <p>MODULE.AI_GEN: ONLINE</p>
                  <p>API.YOUTUBE_V3: CONNECTED</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2 pb-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Performance Data</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <ul className="space-y-2">
                <li className="flex justify-between">
                  <span>Target Format</span>
                  <span className="text-foreground">9:16 Vertical</span>
                </li>
                <li className="flex justify-between">
                  <span>Max Duration</span>
                  <span className="text-foreground">60 Seconds</span>
                </li>
                <li className="flex justify-between">
                  <span>AI Model</span>
                  <span className="text-foreground">GPT-3.5 Turbo</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground">System Architecture</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: "Ingestion", desc: "Raw_Videos monitoring" },
                { title: "Processing", desc: "Auto-trim & mastering" },
                { title: "Distribution", desc: "Direct YouTube upload" }
              ].map((step, i) => (
                <div key={i} className="p-4 border border-border rounded-md bg-muted/50">
                  <div className="text-primary font-bold mb-1 text-xs">0{i+1}</div>
                  <div className="font-bold text-sm mb-1">{step.title}</div>
                  <div className="text-muted-foreground text-xs">{step.desc}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground">Quick Upload</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs mb-4">
              Upload videos straight from your phone gallery or desktop. Drag & drop or tap to browse.
            </p>
            <div className="flex gap-3 flex-wrap mb-4">
              <Button
                variant={quickUpload === "queue" ? "default" : "outline"}
                onClick={() => setQuickUpload(quickUpload === "queue" ? null : "queue")}
                data-testid="button-quick-to-queue"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload to Queue
              </Button>
              <Button
                variant={quickUpload === "vault" ? "default" : "outline"}
                onClick={() => setQuickUpload(quickUpload === "vault" ? null : "vault")}
                data-testid="button-quick-to-vault"
              >
                <FolderOpen className="w-4 h-4 mr-2" />
                Upload to Vault
              </Button>
            </div>
            {quickUpload && (
              <VideoDropZone destination={quickUpload} />
            )}
            {!quickUpload && (
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md border border-border">
                <Smartphone className="w-5 h-5 text-primary shrink-0" />
                <p className="text-xs text-muted-foreground">
                  On iPhone/Android, tap the upload buttons above to pick videos from your photo library. Files go straight to the automation pipeline.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Link href="/automation" className="flex-1">
            <Button size="lg" className="w-full font-black uppercase tracking-widest btn-live" data-testid="button-launch-dashboard">
              Launch Dashboard
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="outline" size="lg" data-testid="button-settings">
              <Settings className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
