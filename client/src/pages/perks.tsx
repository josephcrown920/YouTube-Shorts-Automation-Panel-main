import { useQuery } from "@tanstack/react-query";
import { Perk } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Zap, Crown } from "lucide-react";

export default function PerksPage() {
  const { data: perks, isLoading } = useQuery<Perk[]>({ queryKey: ["/api/perks"] });

  if (isLoading) return <div className="p-8 text-white">Loading Perks...</div>;

  const getTierIcon = (tier: string) => {
    if (tier === 'VIP') return <Crown className="h-6 w-6 text-yellow-500" />;
    if (tier === 'Premium') return <Zap className="h-6 w-6 text-primary" />;
    return <Star className="h-6 w-6 text-white/50" />;
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <header className="mb-12 text-center max-w-2xl mx-auto">
        <h1 className="text-6xl font-black tracking-tighter mb-4 uppercase">Live Matches</h1>
        <p className="text-primary font-bold tracking-[0.3em] uppercase text-sm mb-6">Show Perks & Event Access</p>
        <p className="text-white/60 text-lg text-pretty">Join the movement. Access exclusive benefits and experience NBA Josh like never before.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {perks?.map(perk => (
          <Card key={perk.id} className="bg-white/5 border-white/10 p-8 flex flex-col items-center text-center hover:bg-white/[0.07] transition-colors relative overflow-hidden">
            <div className="mb-6 p-4 rounded-2xl bg-white/5">
              {getTierIcon(perk.tier)}
            </div>
            <Badge className="mb-4 bg-primary/20 text-primary border-0">{perk.tier}</Badge>
            <h3 className="text-2xl font-bold mb-4">{perk.title}</h3>
            <p className="text-white/60 leading-relaxed">{perk.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
