import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Pitch } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Send, Sparkles, History } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function PitchPage() {
  const { toast } = useToast();
  const [targetName, setTargetName] = useState("");
  const [targetType, setTargetType] = useState("Playlist");
  const [context, setContext] = useState("");

  const { data: pitches, isLoading } = useQuery<Pitch[]>({ queryKey: ["/api/pitches"] });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/generate-pitch", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pitches"] });
      toast({ title: "Pitch Generated!", description: "The AI has crafted your pitch." });
      setTargetName("");
      setContext("");
    },
  });

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <header className="mb-12">
        <h1 className="text-5xl font-black tracking-tighter mb-2 flex items-center gap-3 uppercase">
          AI Pitch Machine
          <Sparkles className="h-8 w-8 text-primary" />
        </h1>
        <p className="text-primary font-bold tracking-[0.3em] uppercase text-xs">Out The Mud Records LTD</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <section>
          <Card className="bg-white/5 border-white/10 p-6">
            <h2 className="text-xl font-bold mb-6">Create New Pitch</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-white/40 mb-2 block">Target Name</label>
                <Input 
                  placeholder="e.g. Rap Caviar Curator" 
                  className="bg-white/5 border-white/10"
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-white/40 mb-2 block">Target Type</label>
                <Select value={targetType} onValueChange={setTargetType}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    <SelectItem value="Spotify Playlist">Spotify Playlist</SelectItem>
                    <SelectItem value="Apple Music Playlist">Apple Music Playlist</SelectItem>
                    <SelectItem value="Audiomack Playlist">Audiomack Playlist</SelectItem>
                    <SelectItem value="Radio">Radio Station</SelectItem>
                    <SelectItem value="Label">Record Label</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-white/40 mb-2 block">Pitch Context</label>
                <Textarea 
                  placeholder="Describe the song, the vibe, and why they should listen..." 
                  className="bg-white/5 border-white/10 h-32"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                />
              </div>
              <Button 
                className="w-full bg-primary hover:bg-primary/90 text-white gap-2 h-12"
                disabled={mutation.isPending || !targetName || !context}
                onClick={() => mutation.mutate({ targetName, targetType, context })}
              >
                {mutation.isPending ? "Generating..." : "Generate AI Pitch"}
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <History className="h-5 w-5 text-white/40" />
            Recent Pitches
          </h2>
          {isLoading ? (
            <p className="text-white/40">Loading history...</p>
          ) : (
            <div className="space-y-4">
              {pitches?.map(pitch => (
                <Card key={pitch.id} className="bg-white/5 border-white/10">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold">{pitch.targetName}</h3>
                        <p className="text-xs text-white/40">{pitch.targetType}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] uppercase border-white/10">{pitch.status}</Badge>
                    </div>
                    <div className="bg-black/40 p-3 rounded text-sm text-white/80 border border-white/5 whitespace-pre-wrap font-serif">
                      {pitch.content}
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button size="sm" variant="ghost" className="text-primary hover:text-primary hover:bg-primary/10 gap-2">
                        <Send className="h-3 w-3" />
                        Send Now
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
