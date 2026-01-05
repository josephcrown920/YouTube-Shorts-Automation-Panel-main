import { useQuery } from "@tanstack/react-query";
import { BtsContent } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Camera, Play } from "lucide-react";

export default function BtsPage() {
  const { data: bts, isLoading } = useQuery<BtsContent[]>({ queryKey: ["/api/bts"] });

  if (isLoading) return <div className="p-8 text-white">Loading BTS...</div>;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <header className="mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-2">Behind The Scenes</h1>
        <p className="text-white/60">Exclusive look into the life of NBA Josh</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {bts?.map(content => (
          <Card key={content.id} className="bg-white/5 border-white/10 overflow-hidden relative group cursor-pointer aspect-video">
            <img src={content.thumbnailUrl || ""} alt={content.title} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-700" />
            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex flex-col justify-end p-6">
              <div className="flex items-center gap-3">
                {content.type === 'video' ? <Play className="h-5 w-5 text-primary" /> : <Camera className="h-5 w-5 text-primary" />}
                <h3 className="font-bold text-lg">{content.title}</h3>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
