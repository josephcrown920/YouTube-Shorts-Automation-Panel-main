import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SiPython } from "react-icons/si";
import { Link } from "wouter";

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-gray-900 via-gray-950 to-black p-4">
      <div className="max-w-2xl mx-auto">
        {/* Hero */}
        <div className="text-center mb-12 pt-12">
          <SiPython className="w-16 h-16 text-blue-500 mx-auto mb-4" />
          <h1 className="text-4xl font-bold text-white mb-2">YouTube Shorts Automation by Nba Josh</h1>
          <p className="text-gray-400">Your AI-powered game-changer for viral content</p>
        </div>

        {/* Environment Status */}
        <Card className="mb-6 bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Environment Status</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 mb-4">
              Python environment and all required packages have been installed successfully.
            </p>
            <div className="bg-slate-950 text-slate-50 p-4 rounded-md font-mono text-sm overflow-x-auto mb-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-2">
                <span className="text-green-400">✓</span>
                <span>Installed Packages</span>
              </div>
              <ul className="space-y-1 text-slate-300 text-xs">
                <li>• openai - AI title/description generation</li>
                <li>• moviepy - Video processing & editing</li>
                <li>• pandas - Data management</li>
                <li>• google-api-python-client - YouTube API</li>
                <li>• google-auth-oauthlib - Google OAuth</li>
                <li>• pytz - Timezone handling</li>
                <li>• watchdog - File system monitoring</li>
                <li>• ffmpeg - Video encoding</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="mb-6 bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-gray-300">
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-semibold">1</span>
                <span>Drop videos into the Raw_Videos folder</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-semibold">2</span>
                <span>Automation engine watches for new files</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-semibold">3</span>
                <span>Videos are processed and trimmed to 60 seconds</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-semibold">4</span>
                <span>AI generates catchy titles and descriptions</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-semibold">5</span>
                <span>Videos are automatically uploaded to YouTube</span>
              </li>
            </ol>
          </CardContent>
        </Card>

        {/* Setup Required */}
        <Card className="mb-6 bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Before You Start</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-300">
            <div>
              <p className="font-semibold text-white mb-1">Set Environment Variables:</p>
              <div className="bg-slate-950 p-2 rounded text-xs font-mono text-slate-300 space-y-1 mb-2">
                <div>GOOGLE_CREDENTIALS_JSON = (your Google OAuth JSON)</div>
                <div>OPENAI_API_KEY = (your OpenAI API key)</div>
              </div>
              <p className="text-gray-400">Go to the Secrets tab in your Replit project to add these.</p>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <Link href="/automation">
          <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-go-automation">
            Go to Automation Control Panel
          </Button>
        </Link>
      </div>
    </div>
  );
}
