import { Product } from "@workspace/api-client-react/api.schemas";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ShoppingCart } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useAddToCart } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const addToCart = useAddToCart();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to product detail
    e.stopPropagation();
    
    if (!isAuthenticated) {
      toast({
        title: "Authentication required",
        description: "Please login to add items to your cart",
        variant: "destructive",
      });
      return;
    }

    addToCart.mutate(
      { data: { productId: product.id, quantity: 1 } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
          toast({
            title: "Added to cart",
            description: `${product.name} has been added to your cart.`,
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

  return (
    <Link href={`/products/${product.id}`}>
      <Card className="group h-full overflow-hidden border-border/40 bg-card transition-all hover:border-primary/50 hover:shadow-md hover:shadow-primary/10 cursor-pointer flex flex-col">
        <CardHeader className="p-0 relative aspect-square bg-secondary/30 overflow-hidden">
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.name} 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-secondary text-muted-foreground">
              No image
            </div>
          )}
          
          {product.isFeatured && (
            <Badge className="absolute top-3 left-3 bg-primary text-primary-foreground font-semibold tracking-wider text-[10px] uppercase">
              Featured
            </Badge>
          )}
          
          {product.stock <= 0 && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center backdrop-blur-sm">
              <Badge variant="destructive" className="text-xs uppercase tracking-widest font-bold">Out of Stock</Badge>
            </div>
          )}
          
          <div className="absolute top-3 right-3">
            <Badge variant="outline" className="bg-background/80 backdrop-blur-sm border-border uppercase text-[10px] font-mono tracking-widest">
              {product.category}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="p-4 flex-1 flex flex-col">
          <h3 className="font-semibold text-lg line-clamp-2 leading-tight group-hover:text-primary transition-colors">
            {product.name}
          </h3>
          <div className="mt-auto pt-4 flex items-center justify-between">
            <p className="font-mono text-lg font-bold tracking-tight text-foreground">
              ${product.price.toFixed(2)}
            </p>
          </div>
        </CardContent>
        
        <CardFooter className="p-4 pt-0">
          <Button 
            className="w-full font-semibold uppercase tracking-wider text-xs h-10 group-hover:shadow-[0_0_15px_rgba(var(--primary),0.3)] transition-all" 
            disabled={product.stock <= 0 || addToCart.isPending}
            onClick={handleAddToCart}
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            {addToCart.isPending ? "Adding..." : "Add to Cart"}
          </Button>
        </CardFooter>
      </Card>
    </Link>
  );
}
