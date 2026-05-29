import { useGetOrder } from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, Clock, CreditCard, MapPin } from "lucide-react";
import { format } from "date-fns";

export default function OrderDetail() {
  const [, params] = useRoute("/orders/:id");
  const id = parseInt(params?.id || "0", 10);

  const { data: order, isLoading, isError } = useGetOrder(id, {
    query: { enabled: !!id, queryKey: ["/api/orders", id] }
  });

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

  if (isLoading) {
    return <div className="container max-w-4xl py-12">Loading order details...</div>;
  }

  if (isError || !order) {
    return (
      <div className="container max-w-4xl py-12 text-center">
        <h2 className="text-2xl font-bold uppercase mb-4">Order Not Found</h2>
        <Link href="/orders"><Button>Back to Orders</Button></Link>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-12">
      <Link href="/orders" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary mb-8 transition-colors">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Orders
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight font-mono">
            Order #{order.id.toString().padStart(6, '0')}
          </h1>
          <p className="text-muted-foreground mt-2 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            {format(new Date(order.createdAt), "MMMM dd, yyyy 'at' h:mm a")}
          </p>
        </div>
        <Badge variant="outline" className={`px-4 py-2 text-sm uppercase tracking-widest font-bold ${getStatusColor(order.status)}`}>
          {order.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          {/* Items */}
          <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
            <div className="p-6 border-b border-border/50 bg-secondary/10">
              <h2 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" /> Order Items
              </h2>
            </div>
            <div className="divide-y divide-border/50">
              {order.items.map((item) => (
                <div key={item.id} className="p-6 flex items-center gap-4">
                  <div className="h-16 w-16 bg-secondary/50 rounded flex items-center justify-center shrink-0 overflow-hidden">
                    {item.productImageUrl ? (
                      <img src={item.productImageUrl} alt={item.productName} className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Link href={`/products/${item.productId}`} className="font-bold hover:text-primary transition-colors">
                      {item.productName}
                    </Link>
                    <p className="text-sm text-muted-foreground uppercase tracking-widest mt-1 text-[10px]">Qty: {item.quantity}</p>
                  </div>
                  <div className="font-mono font-bold">
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-6 bg-secondary/10 border-t border-border/50">
              <div className="flex justify-between items-center text-sm mb-2 text-muted-foreground">
                <span className="uppercase tracking-widest text-[10px] font-bold">Subtotal</span>
                <span className="font-mono">${order.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm mb-4 text-muted-foreground">
                <span className="uppercase tracking-widest text-[10px] font-bold">Shipping</span>
                <span className="font-mono">FREE</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="uppercase tracking-widest font-bold">Total</span>
                <span className="font-mono font-bold text-2xl text-primary">${order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-1 space-y-6">
          {/* Shipping Info */}
          <div className="bg-card p-6 rounded-2xl border border-border/50">
            <h2 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 mb-4">
              <MapPin className="h-4 w-4 text-primary" /> Shipping Info
            </h2>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p className="font-bold text-foreground">{order.shippingName}</p>
              <p>{order.shippingAddress}</p>
              <p>{order.shippingCity}</p>
              <p>{order.shippingCountry}</p>
            </div>
            {order.notes && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Notes</p>
                <p className="text-sm italic text-muted-foreground">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Payment Info */}
          <div className="bg-card p-6 rounded-2xl border border-border/50">
            <h2 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 mb-4">
              <CreditCard className="h-4 w-4 text-primary" /> Payment Info
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Method</p>
                <Badge variant="secondary" className="uppercase tracking-widest text-[10px]">
                  {order.paymentMethod.replace("_", " ")}
                </Badge>
              </div>
              
              {order.txid && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">TXID</p>
                  <p className="font-mono text-xs text-muted-foreground break-all bg-background p-2 rounded border border-border/50">{order.txid}</p>
                </div>
              )}
              
              {order.giftCardCode && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Gift Card</p>
                  <p className="font-mono text-xs text-muted-foreground bg-background p-2 rounded border border-border/50">{order.giftCardCode}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
