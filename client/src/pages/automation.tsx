import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@shared/routes";
import { Play, Square, AlertCircle, CheckCircle2, Clock, LayoutDashboard, Home as HomeIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function AutomationPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);

  // Fetch automation status
  const { data: status, isLoading } = useQuery({
    queryKey: [api.automation.status.path],
    queryFn: async () => {
      const res = await fetch(api.automation.status.path);
      return res.json();
    },
    refetchInterval: 2000, // Poll every 2 seconds
  });

  // Start automation mutation
  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.automation.start.path, {
        method: "POST",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        description: "YouTube automation started successfully",
      });
      queryClient.invalidateQueries({ queryKey: [api.automation.status.path] });
      setIsStarting(false);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        description: error.message || "Failed to start automation",
      });
      setIsStarting(false);
    },
  });

  // Stop automation mutation
  const stopMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.automation.stop.path, {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error("Failed to stop automation");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        description: "YouTube automation stopped",
      });
      queryClient.invalidateQueries({ queryKey: [api.automation.status.path] });
      setIsStopping(false);
    },
    onError: () => {
      toast({
        variant: "destructive",
        description: "Failed to stop automation",
      });
      setIsStopping(false);
    },
  });

  const handleStart = () => {
    setIsStarting(true);
    startMutation.mutate();
  };

  const handleStop = () => {
    setIsStopping(true);
    stopMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-950 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">YouTube Shorts Automation by Nba Josh</h1>
            <p className="text-gray-400">Automatically create, process, and upload YouTube Shorts</p>
          </div>
          <div className="flex gap-4">
            <Link href="/dashboard">
              <Button variant="outline" className="border-gray-700 bg-gray-800 text-white hover:bg-gray-700">
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="border-gray-700 bg-gray-800 text-white hover:bg-gray-700">
                <HomeIcon className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
          </div>
        </div>

        {/* Status Card */}
        <Card className="mb-6 bg-gray-800 border-gray-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white">Automation Status</CardTitle>
              {isLoading ? (
                <Badge variant="secondary">Loading...</Badge>
              ) : status?.running ? (
                <Badge className="bg-green-600 hover:bg-green-700">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Running
                </Badge>
              ) : (
                <Badge variant="outline" className="border-gray-600 text-gray-400">
                  Stopped
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {status?.running && status?.startTime && (
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <Clock className="w-4 h-4" />
                Started: {new Date(status.startTime).toLocaleString()}
              </div>
            )}

            {status?.lastError && (
              <div className="flex items-start gap-2 p-3 bg-red-900/20 border border-red-800 rounded-md">
                <AlertCircle className="w-4 h-4 mt-0.5 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-300">{status.lastError}</p>
              </div>
            )}

            <div className="pt-4 border-t border-gray-700">
              <h3 className="text-sm font-semibold text-white mb-3">Setup Instructions:</h3>
              <ol className="space-y-2 text-sm text-gray-300 list-decimal list-inside">
                <li>Create a "Raw_Videos" folder in your project root</li>
                <li>Drop MP4 videos into the Raw_Videos folder</li>
                <li>Click "Start Automation" below</li>
                <li>Videos will be processed and uploaded automatically</li>
              </ol>
            </div>
          </CardContent>
        </Card>

        {/* Controls Card */}
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Controls</CardTitle>
            <CardDescription className="text-gray-400">
              Start or stop the YouTube Shorts automation engine
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Button
                size="lg"
                className="bg-green-600 hover:bg-green-700"
                onClick={handleStart}
                disabled={status?.running || isStarting}
                data-testid="button-start-automation"
              >
                <Play className="w-4 h-4 mr-2" />
                {isStarting ? "Starting..." : "Start Automation"}
              </Button>

              <Button
                size="lg"
                variant="destructive"
                onClick={handleStop}
                disabled={!status?.running || isStopping}
                data-testid="button-stop-automation"
              >
                <Square className="w-4 h-4 mr-2" />
                {isStopping ? "Stopping..." : "Stop Automation"}
              </Button>
            </div>

            <div className="p-4 bg-blue-900/20 border border-blue-800 rounded-md">
              <p className="text-sm text-blue-300">
                💡 <strong>Tip:</strong> Ensure the GOOGLE_CREDENTIALS_JSON environment variable is set
                before starting automation. Check the settings page for instructions.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mt-6 bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Required Setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-300">
            <div>
              <p className="font-semibold text-white mb-1">Google OAuth Credentials:</p>
              <p className="text-gray-400">Set the GOOGLE_CREDENTIALS_JSON environment variable with your Google OAuth credentials JSON</p>
            </div>
            <div>
              <p className="font-semibold text-white mb-1">OpenAI API Key:</p>
              <p className="text-gray-400">Set the OPENAI_API_KEY environment variable to generate AI titles and descriptions</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
