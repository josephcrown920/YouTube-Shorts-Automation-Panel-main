import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SiPython } from "react-icons/si";

export default function Home() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="flex flex-row items-center gap-4">
          <SiPython className="w-10 h-10 text-blue-600" />
          <CardTitle>Python Environment Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            The requested Python packages have been installed successfully.
          </p>
          <div className="bg-slate-950 text-slate-50 p-4 rounded-md font-mono text-sm overflow-x-auto">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-2">
              <span className="text-green-400">➜</span>
              <span>pip list installed</span>
            </div>
            <ul className="space-y-1 text-slate-300">
              <li>openai</li>
              <li>moviepy (ffmpeg installed)</li>
              <li>pandas</li>
              <li>google-api-python-client</li>
              <li>google-auth-httplib2</li>
              <li>google-auth-oauthlib</li>
              <li>pytz</li>
              <li>watchdog</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
