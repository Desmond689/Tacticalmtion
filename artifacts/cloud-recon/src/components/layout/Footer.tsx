import { Link } from "wouter";
import logoPath from "@assets/download_1780078404366.jpg";

export function Footer() {
  return (
    <footer className="border-t border-border/40 bg-card py-12 pb-24 md:py-16">
      <div className="container max-w-screen-2xl">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center gap-2">
              <img src={logoPath} alt="Cloud Recon" className="h-8 w-auto rounded-sm object-cover grayscale opacity-80" />
              <span className="font-bold tracking-tight text-muted-foreground">CLOUD RECON</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Premium vape hardware, e-liquids, and accessories. Experience the future of vaping.
            </p>
          </div>
          
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Shop</h3>
            <Link href="/products" className="text-sm text-muted-foreground hover:text-primary transition-colors">All Products</Link>
            <Link href="/products?category=hardware" className="text-sm text-muted-foreground hover:text-primary transition-colors">Hardware</Link>
            <Link href="/products?category=eliquid" className="text-sm text-muted-foreground hover:text-primary transition-colors">E-Liquids</Link>
            <Link href="/products?category=accessories" className="text-sm text-muted-foreground hover:text-primary transition-colors">Accessories</Link>
          </div>
          
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Support</h3>
            <Link href="/account" className="text-sm text-muted-foreground hover:text-primary transition-colors">My Account</Link>
            <Link href="/orders" className="text-sm text-muted-foreground hover:text-primary transition-colors">Track Order</Link>
            <Link href="/shipping" className="text-sm text-muted-foreground hover:text-primary transition-colors">Shipping Policy</Link>
            <Link href="/returns" className="text-sm text-muted-foreground hover:text-primary transition-colors">Returns</Link>
          </div>
          
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Contact</h3>
            <p className="text-sm text-muted-foreground">support@cloudrecon.com</p>
            <p className="text-sm text-muted-foreground">+1 (555) 123-4567</p>
            <div className="mt-4 flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-widest text-primary/80 uppercase">POWERED BY</span>
              <span className="font-mono text-sm tracking-widest text-muted-foreground">TACTICALMOTION</span>
            </div>
          </div>
        </div>
        
        <div className="mt-12 border-t border-border/40 pt-8 text-center md:text-left md:flex md:items-center md:justify-between">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Cloud Recon. All rights reserved. 21+ only.
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 md:mt-0 text-xs text-muted-foreground">
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
