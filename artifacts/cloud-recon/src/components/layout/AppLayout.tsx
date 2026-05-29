import { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { ChatBubble } from "@/components/ChatBubble";
import { Home, ShoppingBag, ShoppingCart, Package, User } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetCart } from "@workspace/api-client-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  
  const { data: cart } = useGetCart({
    query: {
      enabled: isAuthenticated,
      queryKey: ["/api/cart"],
    },
  });

  const cartItemsCount = cart?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/30">
      <Navbar />
      
      <main className="flex-1 flex flex-col relative">
        {children}
      </main>
      
      <Footer />
      
      {/* Floating Chat Bubble — hidden on mobile (chat is in mobile nav) */}
      <div className="hidden sm:block">
        <ChatBubble />
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border/40 bg-background/95 backdrop-blur pb-safe">
        <div className="flex h-16 items-center justify-around px-4">
          <Link href="/" className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${location === '/' ? 'text-primary' : 'text-muted-foreground'}`}>
            <Home className="h-5 w-5" />
            <span className="text-[10px] font-medium">Home</span>
          </Link>
          <Link href="/products" className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${location === '/products' ? 'text-primary' : 'text-muted-foreground'}`}>
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[10px] font-medium">Shop</span>
          </Link>
          <Link href="/cart" className={`relative flex flex-col items-center justify-center w-full h-full space-y-1 ${location === '/cart' ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cartItemsCount > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                  {cartItemsCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium">Cart</span>
          </Link>
          {isAuthenticated ? (
            <>
              <Link href="/orders" className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${location === '/orders' ? 'text-primary' : 'text-muted-foreground'}`}>
                <Package className="h-5 w-5" />
                <span className="text-[10px] font-medium">Orders</span>
              </Link>
              <Link href="/account" className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${location.startsWith('/account') ? 'text-primary' : 'text-muted-foreground'}`}>
                <User className="h-5 w-5" />
                <span className="text-[10px] font-medium">Profile</span>
              </Link>
            </>
          ) : (
            <Link href="/login" className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${location === '/login' ? 'text-primary' : 'text-muted-foreground'}`}>
              <User className="h-5 w-5" />
              <span className="text-[10px] font-medium">Login</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
