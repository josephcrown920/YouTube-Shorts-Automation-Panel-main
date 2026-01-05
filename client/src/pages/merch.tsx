import { useQuery } from "@tanstack/react-query";
import { Merchandise } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingBag } from "lucide-react";

export default function MerchPage() {
  const { data: merch, isLoading } = useQuery<Merchandise[]>({ queryKey: ["/api/merchandise"] });

  if (isLoading) return <div className="p-8 text-white">Loading Merch...</div>;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <header className="mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-2">Official Merchandise</h1>
        <p className="text-white/60">Out The Mud Records LTD Premium Apparel</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {merch?.map(item => (
          <Card key={item.id} className="bg-white/5 border-white/10 overflow-hidden flex flex-col">
            <div className="aspect-square overflow-hidden bg-white/5">
              <img src={item.imageUrl} alt={item.name} className="object-cover w-full h-full hover:scale-105 transition-transform" />
            </div>
            <CardContent className="p-4 flex-1 flex flex-col">
              <div className="mb-4">
                <p className="text-xs text-primary uppercase font-bold mb-1">{item.category}</p>
                <h3 className="font-bold">{item.name}</h3>
                <p className="text-lg font-mono mt-1">{item.price}</p>
              </div>
              <Button className="w-full mt-auto bg-white text-black hover:bg-white/90 gap-2">
                <ShoppingBag className="h-4 w-4" />
                Add to Cart
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
