import { useQuery } from "@tanstack/react-query";
import { Nft } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ticket } from "lucide-react";

export default function NftsPage() {
  const { data: nfts, isLoading } = useQuery<Nft[]>({ queryKey: ["/api/nfts"] });

  if (isLoading) return <div className="p-8 text-white">Loading NFTs...</div>;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <header className="mb-12">
        <h1 className="text-5xl font-black tracking-tighter mb-2 uppercase">NFT Gallery</h1>
        <p className="text-primary font-bold tracking-[0.3em] uppercase text-xs">Exclusive Digital Drops</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {nfts?.map(nft => (
          <Card key={nft.id} className="bg-white/5 border-white/10 overflow-hidden group hover:border-primary transition-all">
            <div className="aspect-[3/4] overflow-hidden">
              <img src={nft.imageUrl} alt={nft.name} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" />
            </div>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold">{nft.name}</h3>
                  <p className="text-sm text-white/50">{nft.edition}</p>
                </div>
                <Badge variant="secondary" className="bg-primary/20 text-primary border-0">{nft.price}</Badge>
              </div>
              <p className="text-sm text-white/70 mb-6">{nft.description}</p>
              <div className="flex items-center gap-2 text-xs text-white/40 uppercase tracking-widest">
                <Ticket className="h-3 w-3" />
                {nft.dropDate}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
