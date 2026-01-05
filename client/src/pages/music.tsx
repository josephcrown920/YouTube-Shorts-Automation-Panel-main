import { useQuery } from "@tanstack/react-query";
import { Song } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Music, Play } from "lucide-react";
import { useEffect, useState } from "react";

function Countdown({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = new Date(targetDate).getTime() - new Date().getTime();
      if (diff <= 0) {
        setTimeLeft("RELEASED");
        clearInterval(timer);
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return <span className="font-mono text-primary">{timeLeft}</span>;
}

export default function MusicPage() {
  const { data: songs, isLoading } = useQuery<Song[]>({ 
    queryKey: ["/api/songs"],
    refetchInterval: 3000 // Real-time sync
  });

  if (isLoading) return <div className="p-8 text-white">Loading Music...</div>;

  const upcoming = songs?.filter(s => s.isUpcoming) || [];
  const released = songs?.filter(s => !s.isUpcoming) || [];

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <header className="mb-12">
        <h1 className="text-5xl font-black tracking-tighter mb-2 uppercase">OTM Records Dashboard</h1>
        <p className="text-primary font-bold tracking-[0.3em] uppercase text-xs">NBA Josh / Out The Mud Records LTD</p>
      </header>

      {upcoming.length > 0 && (
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <Badge variant="outline" className="text-primary border-primary">Upcoming Drop</Badge>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {upcoming.map(song => (
              <Card key={song.id} className="bg-white/5 border-white/10 overflow-hidden group">
                <div className="flex flex-col md:flex-row">
                  <div className="relative aspect-square w-full md:w-48 overflow-hidden">
                    <img src={song.albumArt} alt={song.title} className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-500" />
                  </div>
                  <CardContent className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-xl font-bold mb-1">{song.title}</h3>
                      <p className="text-white/50 mb-4">{song.artist}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs uppercase tracking-widest text-white/40">Dropping in</p>
                      <div className="text-2xl font-bold">
                        <Countdown targetDate={song.releaseDate} />
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-semibold mb-8 flex items-center gap-2">
          <Music className="h-6 w-6 text-primary" />
          Released Hits
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {released.map(song => (
            <Card key={song.id} className="bg-white/5 border-white/10 overflow-hidden group hover:border-primary/50 transition-colors">
              <div className="relative aspect-square">
                <img src={song.albumArt} alt={song.title} className="object-cover w-full h-full group-hover:opacity-50 transition-opacity" />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="h-14 w-14 rounded-full bg-primary flex items-center justify-center">
                    <Play className="h-6 w-6 fill-black text-black" />
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-bold truncate">{song.title}</h3>
                <div className="flex justify-between items-center mt-2">
                  <p className="text-sm text-white/50">{song.artist}</p>
                  <div className="text-right">
                    <p className="text-xs text-white/40 uppercase">Total Streams</p>
                    <p className="text-sm font-mono text-primary">{(song.streamCount || 0).toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
