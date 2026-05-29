import { useState } from "react";
import { useListOrders, useUpdateOrderStatus } from "@workspace/api-client-react";
import { Order } from "@workspace/api-client-react/api.schemas";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { Eye, ChevronRight, Download } from "lucide-react";

const ORDER_STATUSES = ["pending", "awaiting_payment", "payment_submitted", "under_review", "paid", "rejected"];

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  awaiting_payment: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  payment_submitted: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  under_review: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  paid: "bg-green-500/20 text-green-400 border-green-500/30",
  rejected: "bg-red-500/20 text-red-400 border-red-500/30",
};

export default function AdminOrders() {
  const { data: orders, isLoading } = useListOrders({ query: { queryKey: ["/api/admin/orders"] } });
  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [pendingStatus, setPendingStatus] = useState<string>("");

  const handleStatusChange = (orderId: number, status: string, reason?: string) => {
    updateStatus.mutate(
      { id: orderId, data: { status, ...(reason ? { rejectionReason: reason } : {}) } as any },
      {
        onSuccess: (updated) => {
          queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
          queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
          toast({ title: "Order status updated" });
          if (selectedOrder?.id === orderId) {
            setSelectedOrder({ ...selectedOrder, status } as Order);
          }
          setShowRejectModal(false);
          setRejectionReason("");
        },
        onError: () => toast({ title: "Update failed", variant: "destructive" }),
      }
    );
  };

  const handleStatusSelect = (orderId: number, status: string) => {
    if (status === "rejected") {
      setPendingStatus(status);
      setShowRejectModal(true);
    } else {
      handleStatusChange(orderId, status);
    }
  };

  const confirmReject = () => {
    if (!selectedOrder) return;
    handleStatusChange(selectedOrder.id, "rejected", rejectionReason);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="text-muted-foreground text-sm">Manage and process customer orders.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading orders...</div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-card border border-border/50 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-secondary/30 border-b border-border/50">
                <tr>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Order</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Date</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Customer</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Total</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Status</th>
                  <th className="text-right p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {orders?.map((order) => (
                  <tr key={order.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4 font-mono font-bold text-primary">#{order.id.toString().padStart(6, "0")}</td>
                    <td className="p-4 text-sm text-muted-foreground">{format(new Date(order.createdAt), "MMM dd, yyyy")}</td>
                    <td className="p-4 text-sm">{(order as any).userEmail || "Guest"}</td>
                    <td className="p-4 font-mono font-bold">${(order as any).total?.toFixed(2) || "0.00"}</td>
                    <td className="p-4" onClick={(e) => e.stopPropagation()}>
                      <Select value={order.status} onValueChange={(val) => { setSelectedOrder(order as any); handleStatusSelect(order.id, val); }}>
                        <SelectTrigger className={`w-[170px] h-8 text-xs font-semibold border ${statusColors[order.status] || ""}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORDER_STATUSES.map((s) => (
                            <SelectItem key={s} value={s} className="text-xs capitalize">{s.replace(/_/g, " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => { setSelectedOrder(order as any); }}>
                        <Eye className="h-4 w-4 mr-1" /> View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {orders?.map((order) => (
              <div
                key={order.id}
                className="bg-card border border-border/50 rounded-xl p-4 cursor-pointer hover:border-primary/30 transition-colors"
                onClick={() => setSelectedOrder(order as any)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-mono font-bold text-primary">#{order.id.toString().padStart(6, "0")}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(order.createdAt), "MMM dd, yyyy")}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground mt-1" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{(order as any).userEmail}</span>
                  <span className="font-mono font-bold">${(order as any).total?.toFixed(2)}</span>
                </div>
                <div className="mt-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColors[order.status] || ""}`}>
                    {order.status.replace(/_/g, " ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Order Detail Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={(o) => !o && setSelectedOrder(null)}>
        <DialogContent className="max-w-3xl bg-card border-border/50 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-mono">
              Order #{selectedOrder?.id?.toString().padStart(6, "0")}
            </DialogTitle>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6 pt-2">
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Shipping</h3>
                  <div className="text-sm space-y-1 bg-secondary/20 rounded-lg p-4">
                    <p><strong>Name:</strong> {(selectedOrder as any).shippingName}</p>
                    <p><strong>Address:</strong> {(selectedOrder as any).shippingAddress}</p>
                    <p><strong>City:</strong> {(selectedOrder as any).shippingCity}</p>
                    <p><strong>Country:</strong> {(selectedOrder as any).shippingCountry}</p>
                    {(selectedOrder as any).notes && <p><strong>Notes:</strong> {(selectedOrder as any).notes}</p>}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Payment</h3>
                  <div className="text-sm space-y-2 bg-secondary/20 rounded-lg p-4">
                    <p><strong>Method:</strong> {(selectedOrder as any).paymentMethod?.replace(/_/g, " ")}</p>
                    {(selectedOrder as any).txid && <p><strong>TXID:</strong> <span className="font-mono text-xs break-all">{(selectedOrder as any).txid}</span></p>}
                    {(selectedOrder as any).giftCardCode && <p><strong>Gift Card:</strong> <span className="font-mono">{(selectedOrder as any).giftCardCode}</span></p>}
                    <div>
                      <p className="font-semibold mb-2">Update Status:</p>
                      <Select value={selectedOrder.status} onValueChange={(val) => handleStatusSelect(selectedOrder.id, val)}>
                        <SelectTrigger className={`w-full h-9 text-xs font-semibold border ${statusColors[selectedOrder.status] || ""}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORDER_STATUSES.map((s) => (
                            <SelectItem key={s} value={s} className="text-xs capitalize">{s.replace(/_/g, " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {(selectedOrder as any).rejectionReason && (
                      <div className="mt-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-xs font-semibold text-red-400">Rejection Reason:</p>
                        <p className="text-xs mt-1">{(selectedOrder as any).rejectionReason}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {(selectedOrder as any).proofImageUrl && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Payment Proof</h3>
                  <div className="bg-secondary/20 p-3 rounded-xl border border-border/50 inline-block">
                    <a href={(selectedOrder as any).proofImageUrl} target="_blank" rel="noopener noreferrer">
                      <img
                        src={(selectedOrder as any).proofImageUrl}
                        alt="Payment Proof"
                        className="max-w-xs max-h-64 rounded-lg object-contain"
                      />
                    </a>
                    <a
                      href={(selectedOrder as any).proofImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-primary mt-2 hover:underline"
                    >
                      <Download className="h-3 w-3" /> Download proof
                    </a>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Items</h3>
                <div className="bg-secondary/20 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border/40">
                      <tr>
                        <th className="text-left p-3 font-semibold">Product</th>
                        <th className="text-center p-3 font-semibold">Qty</th>
                        <th className="text-right p-3 font-semibold">Price</th>
                        <th className="text-right p-3 font-semibold">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {(selectedOrder as any).items?.map((item: any) => (
                        <tr key={item.id}>
                          <td className="p-3">{item.productName}</td>
                          <td className="p-3 text-center">{item.quantity}</td>
                          <td className="p-3 text-right font-mono">${item.price.toFixed(2)}</td>
                          <td className="p-3 text-right font-mono font-bold">${(item.price * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-border/40">
                      <tr>
                        <td colSpan={3} className="p-3 text-right font-bold">Total</td>
                        <td className="p-3 text-right font-mono font-bold text-primary text-lg">
                          ${(selectedOrder as any).total?.toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="max-w-md bg-card border-border/50">
          <DialogHeader>
            <DialogTitle>Reject Order</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">Please provide a reason for rejecting this order. The customer will see this message.</p>
            <Textarea
              placeholder="e.g. Payment not received, invalid transaction ID..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="resize-none h-28"
            />
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => { setShowRejectModal(false); setRejectionReason(""); }}>
                Cancel
              </Button>
              <Button variant="destructive" className="flex-1" onClick={confirmReject} disabled={updateStatus.isPending}>
                Reject Order
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
