import { useGetFeaturedProducts, useRecordView } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useEffect } from "react";
import { ShieldCheck, Truck, Zap, Clock } from "lucide-react";

export default function Home() {
  const { data: featuredProducts, isLoading } = useGetFeaturedProducts();
  const recordView = useRecordView();

  useEffect(() => {
    recordView.mutate(undefined as any);
  }, []);

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative w-full h-[55vh] min-h-[340px] md:h-[80vh] md:min-h-[560px] flex items-center justify-center overflow-hidden">
        {/* Abstract dark neon background */}
        <div className="absolute inset-0 bg-background z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] md:w-[800px] md:h-[800px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
        </div>
        
        <div className="container relative z-10 text-center px-4 max-w-4xl mx-auto flex flex-col items-center gap-4 md:gap-6">
          <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-primary/50 text-xs md:text-sm px-3 py-1 animate-in slide-in-from-bottom-4 duration-500">
            Premium Vape Experience
          </Badge>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tighter uppercase font-mono animate-in slide-in-from-bottom-6 duration-700 leading-tight">
            Into The <span className="text-primary drop-shadow-[0_0_15px_rgba(var(--primary),0.8)]">Cloud</span>
          </h1>
          <p className="text-sm md:text-xl text-muted-foreground max-w-2xl animate-in slide-in-from-bottom-8 duration-1000 hidden sm:block">
            Sleek hardware. Premium liquids. Unmatched atmosphere. Elevate your vaping experience with TacticalMotion.
          </p>
          <div className="flex items-center gap-3 mt-2 md:mt-4 animate-in slide-in-from-bottom-10 duration-1000">
            <Link href="/products">
              <Button size="lg" className="h-10 md:h-14 px-5 md:px-8 text-sm md:text-lg font-bold tracking-widest uppercase hover:shadow-[0_0_20px_rgba(var(--primary),0.5)] transition-all">
                Shop Collection
              </Button>
            </Link>
            <Link href="/products?category=hardware">
              <Button variant="outline" size="lg" className="h-10 md:h-14 px-5 md:px-8 text-sm md:text-lg font-bold tracking-widest uppercase border-primary/50 hover:bg-primary/10">
                View Hardware
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-border/40 bg-card/50">
        <div className="container max-w-screen-2xl py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Truck className="h-6 w-6" />
              </div>
              <h3 className="font-semibold tracking-wide">Fast Shipping</h3>
              <p className="text-xs text-muted-foreground">Free on orders over $50</p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="font-semibold tracking-wide">Verified Authentic</h3>
              <p className="text-xs text-muted-foreground">100% genuine products</p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="font-semibold tracking-wide">Crypto Accepted</h3>
              <p className="text-xs text-muted-foreground">Pay with BTC seamlessly</p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="font-semibold tracking-wide">24/7 Support</h3>
              <p className="text-xs text-muted-foreground">Always here to help</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 container max-w-screen-2xl">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold tracking-tight uppercase">Featured Intel</h2>
            <p className="text-muted-foreground mt-1">Our top picks for the week.</p>
          </div>
          <Link href="/products">
            <Button variant="ghost" className="hidden sm:flex hover:text-primary">
              View All Products
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : featuredProducts?.length === 0 ? (
          <div className="text-center py-20 bg-secondary/20 rounded-xl border border-border border-dashed">
            <p className="text-muted-foreground">No featured products right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {featuredProducts?.slice(0, 4).map((product, index) => (
              <div 
                key={product.id} 
                className="animate-in fade-in slide-in-from-bottom-8 fill-mode-both"
                style={{ animationDelay: `${index * 150}ms` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
        
        <div className="mt-8 sm:hidden flex justify-center">
          <Link href="/products">
            <Button variant="outline" className="w-full">View All Products</Button>
          </Link>
        </div>
      </section>
      
      {/* Newsletter / CTA */}
      <section className="py-24 bg-card border-t border-border/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] pointer-events-none translate-x-1/2 -translate-y-1/2" />
        <div className="container max-w-screen-xl relative z-10 text-center">
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight uppercase mb-4">Join The Recon</h2>
          <p className="text-muted-foreground max-w-xl mx-auto mb-8 text-lg">
            Subscribe for exclusive drops, restock alerts, and insider deals. No spam.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <Input type="email" placeholder="ENTER YOUR EMAIL" className="h-12 bg-background border-border/50 focus-visible:ring-primary uppercase text-sm tracking-wider" />
            <Button className="h-12 px-8 font-bold tracking-widest uppercase">Subscribe</Button>
          </div>
        </div>
      </section>
    </div>
  );
}

// Add these imports to the top of the file
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
