import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SiPython } from "react-icons/si";
import { Music, Mic2, Sparkles, Youtube, Share2 } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-950 via-gray-950 to-black p-4">
      <div className="max-w-2xl mx-auto">
        {/* Hero */}
        <div className="text-center mb-12 pt-12">
          <div className="relative inline-block mb-4">
            <Mic2 className="w-16 h-16 text-purple-500 mx-auto" />
            <Music className="w-6 h-6 text-pink-500 absolute -top-2 -right-2 animate-bounce" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
            YouTube Shorts Automation by Nba Josh
          </h1>
          <p className="text-gray-400 italic">Hit the high notes of viral content with AI</p>
        </div>

        {/* Environment Status */}
        <Card className="mb-6 bg-gray-900/50 border-purple-500/30 backdrop-blur-sm hover-elevate">
          <CardHeader className="flex flex-row items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            <CardTitle className="text-white">Studio Status</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 mb-4 text-sm">
              Your AI producer is ready. The environment is tuned and all instruments are synced.
            </p>
            <div className="bg-slate-950/80 text-slate-50 p-4 rounded-md font-mono text-xs overflow-x-auto mb-4 border border-slate-800">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-2">
                <span className="text-purple-400">✓</span>
                <span>Vocal & Video Engine Active</span>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-300">
                <li>• OpenAI Composer</li>
                <li>• MoviePy Director</li>
                <li>• YouTube Stage</li>
                <li>• Google Backstage</li>
                <li>• Timezone Sync</li>
                <li>• Watchdog Scout</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="mb-6 bg-gray-900/50 border-pink-500/30 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center gap-2">
            <Youtube className="w-5 h-5 text-red-500" />
            <CardTitle className="text-white">The Viral Symphony</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4 text-gray-300">
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold">1</span>
                <span>Drop raw talent (videos) into the Raw_Videos folder</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold">2</span>
                <span>The system monitors for your new performance</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold">3</span>
                <span>Mastering: Auto-trimmed to perfect 60s shorts</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold">4</span>
                <span>Lyrics: AI writes catchy titles & hooks</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold">5</span>
                <span>World Tour: Automatic upload to your channel</span>
              </li>
            </ol>
          </CardContent>
        </Card>

        {/* Shortcuts / Mobile Fix */}
        <Card className="mb-8 bg-purple-900/20 border-purple-500/20">
          <CardHeader className="flex flex-row items-center gap-2">
            <Share2 className="w-5 h-5 text-blue-400" />
            <CardTitle className="text-white text-base">Mobile Shortcut Fix</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-400">
            <p>If sharing from your phone stopped working, ensure your phone's shortcut points to the correct Replit URL and permissions are granted.</p>
          </CardContent>
        </Card>

        {/* CTA */}
        <Link href="/automation">
          <Button size="lg" className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold h-12" data-testid="button-go-automation">
            Open Control Center
          </Button>
        </Link>
      </div>
    </div>
  );
}
