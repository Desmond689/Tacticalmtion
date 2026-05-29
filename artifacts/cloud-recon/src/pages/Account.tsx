import { useGetMe, useLogout } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { User, LogOut, Package, Shield, Mail, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function Account() {
  const { logout } = useAuth();
  const [, setLocation] = useLocation();
  const logoutMutation = useLogout();

  const { data: user, isLoading } = useGetMe({
    query: { queryKey: ["/api/auth/me"] }
  });

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        logout();
        setLocation("/login");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="container max-w-3xl py-12">
        <Skeleton className="h-32 w-full rounded-2xl mb-8" />
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="container max-w-4xl py-12">
      <h1 className="text-3xl md:text-4xl font-bold uppercase tracking-tighter mb-8">Operative Profile</h1>

      <div className="bg-card p-8 rounded-2xl border border-border/50 mb-8 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] pointer-events-none" />
        
        <div className="h-24 w-24 bg-secondary border border-border rounded-full flex items-center justify-center shrink-0 z-10">
          <User className="h-10 w-10 text-muted-foreground" />
        </div>
        
        <div className="flex-1 text-center md:text-left z-10">
          <h2 className="text-2xl font-bold uppercase tracking-tight">{user.name}</h2>
          <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6 mt-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><Mail className="h-4 w-4" /> {user.email}</span>
            <span className="flex items-center gap-2"><Shield className="h-4 w-4" /> Role: <span className="uppercase text-primary font-bold">{user.role}</span></span>
            <span className="flex items-center gap-2"><Calendar className="h-4 w-4" /> Joined: {format(new Date(user.createdAt), "MMM yyyy")}</span>
          </div>
        </div>

        <div className="z-10">
          <Button variant="destructive" onClick={handleLogout} disabled={logoutMutation.isPending} className="uppercase tracking-widest font-bold">
            <LogOut className="mr-2 h-4 w-4" /> Logout
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-card p-8 rounded-2xl border border-border/50 hover:border-primary/30 transition-colors">
          <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold uppercase tracking-tight mb-2">Order History</h3>
          <p className="text-muted-foreground mb-6">View your past orders, track current shipments, and check order statuses.</p>
          <Link href="/orders">
            <Button className="w-full font-bold uppercase tracking-widest">View Orders</Button>
          </Link>
        </div>

        {user.role === "admin" && (
          <div className="bg-card p-8 rounded-2xl border border-border/50 hover:border-primary/30 transition-colors">
            <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-tight mb-2">Admin Terminal</h3>
            <p className="text-muted-foreground mb-6">Access the administrative dashboard to manage products, users, and store settings.</p>
            <Link href="/admin">
              <Button variant="secondary" className="w-full font-bold uppercase tracking-widest border border-primary/20 text-primary hover:bg-primary/10">Access Terminal</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
