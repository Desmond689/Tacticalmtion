import { useState } from "react";
import { useListOrders, useUpdateOrderStatus } from "@workspace/api-client-react";
import { Order } from "@workspace/api-client-react/api.schemas";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

const ORDER_STATUSES = ["pending", "awaiting_payment", "payment_submitted", "under_review", "paid", "rejected"];

export default function AdminOrders() {
  const { data: orders, isLoading } = useListOrders({ query: { queryKey: ["/api/admin/orders"] } });
  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleStatusChange = (orderId: number, status: string) => {
    updateStatus.mutate(
      { id: orderId, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
          queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
          toast({ title: "Status updated" });
          if (selectedOrder?.id === orderId) {
            setSelectedOrder({ ...selectedOrder, status });
          }
        }
      }
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500/20 text-yellow-500";
      case "awaiting_payment": return "bg-orange-500/20 text-orange-500";
      case "payment_submitted": return "bg-blue-500/20 text-blue-500";
      case "under_review": return "bg-purple-500/20 text-purple-500";
      case "paid": return "bg-green-500/20 text-green-500";
      case "rejected": return "bg-red-500/20 text-red-500";
      default: return "bg-secondary";
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold uppercase tracking-tight">Orders</h1>
        <p className="text-muted-foreground">Manage and process customer orders.</p>
      </div>

      <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/20">
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : orders?.map(order => (
              <TableRow key={order.id} className="cursor-pointer hover:bg-secondary/30" onClick={() => { setSelectedOrder(order); setIsDialogOpen(true); }}>
                <TableCell className="font-mono font-bold">#{order.id.toString().padStart(6, '0')}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{format(new Date(order.createdAt), "MMM dd, yyyy")}</TableCell>
                <TableCell>{order.userEmail || "Guest"}</TableCell>
                <TableCell className="font-mono font-bold">${order.total.toFixed(2)}</TableCell>
                <TableCell onClick={e => e.stopPropagation()}>
                  <Select value={order.status} onValueChange={(val) => handleStatusChange(order.id, val)}>
                    <SelectTrigger className={`w-[160px] h-8 text-xs font-bold uppercase tracking-widest ${getStatusColor(order.status)} border-none`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUSES.map(s => (
                        <SelectItem key={s} value={s} className="text-xs uppercase font-bold tracking-widest">{s.replace("_", " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="uppercase tracking-widest text-[10px] font-bold">View Details</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl bg-card border-border/50 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-widest font-mono text-xl">
              Order #{selectedOrder?.id.toString().padStart(6, '0')}
            </DialogTitle>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-8 py-4">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-bold uppercase tracking-widest text-xs text-muted-foreground border-b border-border/50 pb-2">Customer & Shipping</h3>
                  <div className="text-sm space-y-1">
                    <p><strong className="uppercase">Email:</strong> {selectedOrder.userEmail}</p>
                    <p><strong className="uppercase">Name:</strong> {selectedOrder.shippingName}</p>
                    <p><strong className="uppercase">Address:</strong> {selectedOrder.shippingAddress}</p>
                    <p><strong className="uppercase">City/Zip:</strong> {selectedOrder.shippingCity}</p>
                    <p><strong className="uppercase">Country:</strong> {selectedOrder.shippingCountry}</p>
                    {selectedOrder.notes && <p><strong className="uppercase">Notes:</strong> {selectedOrder.notes}</p>}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold uppercase tracking-widest text-xs text-muted-foreground border-b border-border/50 pb-2">Payment Details</h3>
                  <div className="text-sm space-y-2">
                    <p className="flex items-center gap-2">
                      <strong className="uppercase">Method:</strong> 
                      <Badge variant="secondary" className="uppercase tracking-widest text-[10px]">{selectedOrder.paymentMethod.replace("_", " ")}</Badge>
                    </p>
                    {selectedOrder.txid && <p><strong className="uppercase">TXID:</strong> <br/><span className="font-mono text-xs text-muted-foreground break-all">{selectedOrder.txid}</span></p>}
                    {selectedOrder.giftCardCode && <p><strong className="uppercase">Gift Card:</strong> <span className="font-mono text-xs">{selectedOrder.giftCardCode}</span></p>}
                    <p>
                      <strong className="uppercase block mb-1">Status:</strong>
                      <Select value={selectedOrder.status} onValueChange={(val) => handleStatusChange(selectedOrder.id, val)}>
                        <SelectTrigger className={`w-full h-8 text-xs font-bold uppercase tracking-widest ${getStatusColor(selectedOrder.status)} border-none`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORDER_STATUSES.map(s => <SelectItem key={s} value={s} className="text-xs uppercase font-bold tracking-widest">{s.replace("_", " ")}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </p>
                  </div>
                </div>
              </div>

              {selectedOrder.proofImageUrl && (
                <div className="space-y-4">
                  <h3 className="font-bold uppercase tracking-widest text-xs text-muted-foreground border-b border-border/50 pb-2">Payment Proof</h3>
                  <div className="bg-secondary/20 p-2 rounded-xl border border-border/50 max-w-sm">
                    <a href={selectedOrder.proofImageUrl} target="_blank" rel="noopener noreferrer">
                      <img src={selectedOrder.proofImageUrl} alt="Payment Proof" className="w-full h-auto rounded-lg object-contain max-h-[300px]" />
                    </a>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h3 className="font-bold uppercase tracking-widest text-xs text-muted-foreground border-b border-border/50 pb-2">Order Items</h3>
                <Table>
                  <TableHeader className="bg-secondary/10">
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-center">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items.map(item => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="text-center">{item.quantity}</TableCell>
                        <TableCell className="text-right font-mono">${item.price.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-mono font-bold">${(item.price * item.quantity).toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-secondary/10 hover:bg-secondary/10">
                      <TableCell colSpan={3} className="text-right font-bold uppercase tracking-widest text-xs">Total</TableCell>
                      <TableCell className="text-right font-mono font-bold text-primary text-lg">${selectedOrder.total.toFixed(2)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
