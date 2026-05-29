import { useListOrders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, ChevronRight } from "lucide-react";
import { format } from "date-fns";

export default function Orders() {
  const { data: orders, isLoading } = useListOrders();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500/20 text-yellow-500 border-yellow-500/50";
      case "awaiting_payment": return "bg-orange-500/20 text-orange-500 border-orange-500/50";
      case "payment_submitted": return "bg-blue-500/20 text-blue-500 border-blue-500/50";
      case "under_review": return "bg-purple-500/20 text-purple-500 border-purple-500/50";
      case "paid": return "bg-green-500/20 text-green-500 border-green-500/50";
      case "rejected": return "bg-red-500/20 text-red-500 border-red-500/50";
      default: return "bg-secondary text-foreground border-border";
    }
  };

  const getStatusText = (status: string) => {
    return status.replace(/_/g, " ");
  };

  return (
    <div className="container max-w-5xl py-12">
      <h1 className="text-3xl md:text-4xl font-bold uppercase tracking-tighter mb-8">Order History</h1>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      ) : !orders || orders.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border/50">
          <div className="h-20 w-20 bg-secondary/50 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="h-10 w-10 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold uppercase tracking-tight mb-2">No Orders Found</h2>
          <p className="text-muted-foreground mb-8">You haven't placed any orders yet.</p>
          <Link href="/products">
            <Button className="font-bold tracking-widest uppercase">Start Shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <div className="bg-card hover:bg-secondary/30 p-6 rounded-xl border border-border/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-6 cursor-pointer group">
                
                <div className="flex items-center gap-6">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Package className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-bold text-lg font-mono">#{order.id.toString().padStart(6, '0')}</h3>
                      <Badge variant="outline" className={`uppercase tracking-widest text-[10px] ${getStatusColor(order.status)}`}>
                        {getStatusText(order.status)}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(order.createdAt), "MMM dd, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-8 border-t md:border-t-0 border-border/50 pt-4 md:pt-0">
                  <div className="text-left md:text-right">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Total</p>
                    <p className="font-bold font-mono text-lg">${order.total.toFixed(2)}</p>
                  </div>
                  
                  <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <ChevronRight className="h-5 w-5" />
                  </div>
                </div>

              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
