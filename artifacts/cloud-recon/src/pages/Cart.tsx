import { useGetCart, useRemoveCartItem, useUpdateCartItem } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useLocation } from "wouter";
import { Trash2, ArrowRight, ShoppingCart } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export default function Cart() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // If not authenticated, prompt to login
  if (!isAuthenticated) {
    return (
      <div className="container max-w-4xl py-20 flex flex-col items-center justify-center text-center">
        <div className="h-20 w-20 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
          <ShoppingCart className="h-10 w-10 text-muted-foreground" />
        </div>
        <h1 className="text-3xl font-bold uppercase tracking-tight mb-4">Authentication Required</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          You need to be logged in to view and manage your shopping cart.
        </p>
        <Link href="/login">
          <Button size="lg" className="font-bold tracking-widest uppercase px-8">
            Login / Register
          </Button>
        </Link>
      </div>
    );
  }

  const { data: cartItems, isLoading } = useGetCart({
    query: {
      queryKey: ["/api/cart"],
    }
  });

  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const handleUpdateQuantity = (id: number, quantity: number, maxStock: number) => {
    if (quantity < 1) return;
    if (quantity > maxStock) {
      toast({
        title: "Stock limit reached",
        description: `Only ${maxStock} items available in stock.`,
        variant: "destructive"
      });
      return;
    }

    updateItem.mutate(
      { id, data: { quantity } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
        }
      }
    );
  };

  const handleRemove = (id: number) => {
    removeItem.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
          toast({
            title: "Item removed",
            description: "Item has been removed from your cart."
          });
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="container max-w-5xl py-12">
        <h1 className="text-3xl font-bold uppercase tracking-tight mb-8">Secure Cart</h1>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
          <div>
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="container max-w-4xl py-24 flex flex-col items-center justify-center text-center bg-card/30 mt-12 rounded-2xl border border-border/50">
        <div className="h-24 w-24 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
          <ShoppingCart className="h-10 w-10 text-muted-foreground" />
        </div>
        <h1 className="text-3xl font-bold uppercase tracking-tight mb-4">Cart is Empty</h1>
        <p className="text-muted-foreground mb-8">Your loadout is currently empty. Gear up for your next session.</p>
        <Link href="/products">
          <Button size="lg" className="font-bold tracking-widest uppercase h-12 px-8">
            Return to Shop
          </Button>
        </Link>
      </div>
    );
  }

  const subtotal = cartItems.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);

  return (
    <div className="container max-w-6xl py-8 md:py-12">
      <h1 className="text-3xl md:text-4xl font-bold uppercase tracking-tighter mb-8">Secure Cart</h1>

      <div className="grid lg:grid-cols-3 gap-8 lg:gap-12">
        <div className="lg:col-span-2 space-y-6">
          <div className="hidden md:grid grid-cols-12 gap-4 pb-4 border-b border-border/50 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <div className="col-span-6">Product</div>
            <div className="col-span-2 text-center">Price</div>
            <div className="col-span-3 text-center">Quantity</div>
            <div className="col-span-1"></div>
          </div>

          <div className="space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 bg-card rounded-xl border border-border/50 transition-all hover:border-primary/50">
                <div className="col-span-1 md:col-span-6 flex items-center gap-4">
                  <div className="h-20 w-20 shrink-0 bg-secondary/50 rounded-lg overflow-hidden flex items-center justify-center">
                    {item.product.imageUrl ? (
                      <img src={item.product.imageUrl} alt={item.product.name} className="h-full w-full object-cover" />
                    ) : (
                      <ShoppingCart className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.product.id}`} className="font-bold text-base md:text-lg hover:text-primary transition-colors line-clamp-1">
                      {item.product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground font-mono mt-1 uppercase">
                      Stock: {item.product.stock}
                    </p>
                    {/* Mobile: price + remove inline */}
                    <div className="flex items-center gap-3 mt-2 md:hidden">
                      <span className="font-mono font-bold text-sm">${item.product.price.toFixed(2)}</span>
                      <button
                        onClick={() => handleRemove(item.id)}
                        disabled={removeItem.isPending}
                        className="text-xs text-destructive hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>

                <div className="hidden md:block col-span-2 text-center">
                  <span className="font-mono font-bold">${item.product.price.toFixed(2)}</span>
                </div>

                <div className="col-span-1 md:col-span-3 flex justify-start md:justify-center">
                  <div className="flex items-center border border-input rounded-md h-10 bg-background">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-full w-10 rounded-none rounded-l-md"
                      onClick={() => handleUpdateQuantity(item.id, item.quantity - 1, item.product.stock)}
                      disabled={updateItem.isPending}
                    >
                      -
                    </Button>
                    <div className="w-10 text-center font-mono text-sm">{item.quantity}</div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-full w-10 rounded-none rounded-r-md"
                      onClick={() => handleUpdateQuantity(item.id, item.quantity + 1, item.product.stock)}
                      disabled={updateItem.isPending || item.quantity >= item.product.stock}
                    >
                      +
                    </Button>
                  </div>
                </div>

                <div className="hidden md:flex col-span-1 justify-center">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleRemove(item.id)}
                    disabled={removeItem.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-card p-6 rounded-2xl border border-border/50 sticky top-24">
            <h2 className="text-xl font-bold uppercase tracking-tight mb-6">Order Summary</h2>
            
            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="font-mono">Calculated at checkout</span>
              </div>
              <div className="border-t border-border/50 pt-4 mt-4 flex justify-between">
                <span className="font-bold uppercase tracking-widest text-sm">Total</span>
                <span className="font-mono font-bold text-xl text-primary">${subtotal.toFixed(2)}</span>
              </div>
            </div>

            <Button 
              className="w-full h-14 text-base font-bold tracking-widest uppercase hover:shadow-[0_0_20px_rgba(var(--primary),0.4)] transition-all group"
              onClick={() => setLocation("/checkout")}
            >
              Proceed to Checkout
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
            
            <div className="mt-6 flex items-center justify-center gap-4 text-muted-foreground opacity-50 grayscale">
              {/* Fake payment badges */}
              <div className="h-8 w-12 bg-foreground/10 rounded flex items-center justify-center font-bold text-[10px]">BTC</div>
              <div className="h-8 w-12 bg-foreground/10 rounded flex items-center justify-center font-bold text-[10px]">GIFT</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
