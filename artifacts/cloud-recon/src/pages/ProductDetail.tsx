import { useRoute } from "wouter";
import { useGetProduct, useAddToCart } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, ArrowLeft, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const id = parseInt(params?.id || "0", 10);
  
  const { data: product, isLoading, isError } = useGetProduct(id, {
    query: {
      enabled: !!id,
      queryKey: ["/api/products", id]
    }
  });

  const [quantity, setQuantity] = useState(1);
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const addToCart = useAddToCart();

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication required",
        description: "Please login to add items to your cart",
        variant: "destructive",
      });
      return;
    }

    addToCart.mutate(
      { data: { productId: id, quantity } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
          toast({
            title: "Added to cart",
            description: `${quantity}x ${product?.name} has been added to your cart.`,
          });
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Could not add item to cart.",
            variant: "destructive",
          });
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="container max-w-screen-xl py-8">
        <div className="grid md:grid-cols-2 gap-10">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="space-y-6 pt-6">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-1/4" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[50vh] py-12">
        <h2 className="text-2xl font-bold uppercase tracking-tight mb-4">Product Not Found</h2>
        <Link href="/products">
          <Button>Back to Shop</Button>
        </Link>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0;

  return (
    <div className="container max-w-screen-xl py-8">
      <Link href="/products" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary mb-8 transition-colors">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Shop
      </Link>

      <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
        {/* Product Image */}
        <div className="relative aspect-square bg-card rounded-2xl border border-border/50 overflow-hidden flex items-center justify-center p-8 group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.name} 
              className="w-full h-full object-contain filter drop-shadow-2xl transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="text-muted-foreground font-mono text-sm uppercase tracking-widest">
              No Image Available
            </div>
          )}
          
          <div className="absolute top-4 left-4 flex flex-col gap-2">
            <Badge className="bg-background/80 backdrop-blur border-border text-foreground uppercase tracking-widest font-mono text-xs py-1 px-3">
              {product.category}
            </Badge>
            {product.isFeatured && (
              <Badge className="bg-primary text-primary-foreground uppercase tracking-widest font-mono text-xs py-1 px-3">
                Featured
              </Badge>
            )}
          </div>
        </div>

        {/* Product Details */}
        <div className="flex flex-col">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tighter uppercase leading-tight mb-4">
            {product.name}
          </h1>
          
          <div className="text-3xl font-mono font-bold text-primary mb-6">
            ${product.price.toFixed(2)}
          </div>
          
          <div className="prose prose-invert max-w-none mb-8 text-muted-foreground">
            <p className="leading-relaxed">{product.description || "No description provided."}</p>
          </div>
          
          <div className="mb-8 space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-border/50">
              <span className="font-semibold uppercase tracking-wider text-xs text-muted-foreground">Availability</span>
              {isOutOfStock ? (
                <Badge variant="destructive" className="uppercase tracking-widest font-bold">Out of Stock</Badge>
              ) : (
                <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30 uppercase tracking-widest font-bold">
                  In Stock ({product.stock})
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-auto space-y-6 bg-card/50 p-6 rounded-xl border border-border/50">
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-input rounded-md h-12 bg-background">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-full rounded-none rounded-l-md"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={isOutOfStock}
                >
                  -
                </Button>
                <div className="w-12 text-center font-mono font-bold">{quantity}</div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-full rounded-none rounded-r-md"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={isOutOfStock}
                >
                  +
                </Button>
              </div>
              
              <Button 
                className="flex-1 h-12 font-bold tracking-widest uppercase text-base hover:shadow-[0_0_20px_rgba(var(--primary),0.4)] transition-all"
                disabled={isOutOfStock || addToCart.isPending}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                {addToCart.isPending ? "Adding..." : "Add to Cart"}
              </Button>
            </div>
            
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
              <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                <Truck className="h-5 w-5 text-primary" />
                <span className="text-[10px] uppercase tracking-widest font-bold">Fast Delivery</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <span className="text-[10px] uppercase tracking-widest font-bold">Authentic</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                <RotateCcw className="h-5 w-5 text-primary" />
                <span className="text-[10px] uppercase tracking-widest font-bold">Returns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
