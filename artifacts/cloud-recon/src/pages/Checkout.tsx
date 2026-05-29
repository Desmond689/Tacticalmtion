import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useGetCart, useGetSettings, useCreateOrder, useClearCart, useUploadFile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, UploadCloud, CheckCircle2, Bitcoin, CreditCard } from "lucide-react";
import { fileToBase64 } from "@/lib/file-utils";

const checkoutSchema = z.object({
  shippingName: z.string().min(2, "Name is required"),
  shippingAddress: z.string().min(5, "Address is required"),
  shippingCity: z.string().min(2, "City is required"),
  shippingCountry: z.string().min(2, "Country is required"),
  notes: z.string().optional(),
  paymentMethod: z.enum(["btc", "gift_card"]),
  txid: z.string().optional(),
  giftCardCode: z.string().optional(),
  proofImageUrl: z.string().optional(),
}).refine(data => {
  if (data.paymentMethod === "btc" && !data.txid) return false;
  return true;
}, { message: "Transaction ID is required for BTC payments", path: ["txid"] })
  .refine(data => {
    if (data.paymentMethod === "gift_card" && !data.giftCardCode) return false;
    return true;
  }, { message: "Gift card code is required", path: ["giftCardCode"] });

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: cartItems, isLoading: cartLoading } = useGetCart({ query: { queryKey: ["/api/cart"] } });
  const { data: settings } = useGetSettings({ query: { queryKey: ["/api/settings"] } });
  const createOrder = useCreateOrder();
  const clearCart = useClearCart();
  const uploadFile = useUploadFile();

  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [proofPreview, setProofPreview] = useState<string | null>(null);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      shippingName: "",
      shippingAddress: "",
      shippingCity: "",
      shippingCountry: "",
      notes: "",
      paymentMethod: "btc",
      txid: "",
      giftCardCode: "",
      proofImageUrl: "",
    },
  });

  const paymentMethod = form.watch("paymentMethod");

  const subtotal = cartItems?.reduce((acc, item) => acc + (item.product.price * item.quantity), 0) || 0;

  if (cartLoading) return <div className="container py-20 flex justify-center">Loading cart...</div>;
  
  if (!cartItems || cartItems.length === 0) {
    setLocation("/cart");
    return null;
  }

  const handleCopyBtc = () => {
    if (settings?.btcAddress) {
      navigator.clipboard.writeText(settings.btcAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied!", description: "BTC address copied to clipboard." });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "proofs" } });
      form.setValue("proofImageUrl", result.url);
      setProofPreview(result.url);
      toast({ title: "Upload complete", description: "Proof image attached successfully." });
    } catch (err) {
      toast({ title: "Upload failed", description: "Could not upload image.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = (data: CheckoutFormValues) => {
    createOrder.mutate(
      { data },
      {
        onSuccess: (order) => {
          clearCart.mutate(undefined, {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
              toast({ title: "Order Placed", description: "Your order has been submitted successfully." });
              setLocation(`/orders/${order.id}`);
            }
          });
        },
        onError: () => {
          toast({ title: "Checkout Failed", description: "There was an error processing your order.", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="container max-w-6xl py-12">
      <h1 className="text-3xl md:text-4xl font-bold uppercase tracking-tighter mb-8">Checkout</h1>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid lg:grid-cols-3 gap-12">
          
          <div className="lg:col-span-2 space-y-10">
            {/* Shipping Info */}
            <div className="bg-card p-6 rounded-2xl border border-border/50 space-y-6">
              <h2 className="text-xl font-bold uppercase tracking-tight">Shipping Information</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <FormField control={form.control} name="shippingName" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">Full Name</FormLabel>
                    <FormControl><Input {...field} className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shippingCountry" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">Country</FormLabel>
                    <FormControl><Input {...field} className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shippingAddress" render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">Street Address</FormLabel>
                    <FormControl><Input {...field} className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shippingCity" render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">City / State / Zip</FormLabel>
                    <FormControl><Input {...field} className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">Order Notes (Optional)</FormLabel>
                    <FormControl><Textarea {...field} className="bg-background/50 resize-none" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-card p-6 rounded-2xl border border-border/50 space-y-6">
              <h2 className="text-xl font-bold uppercase tracking-tight">Payment Method</h2>
              
              <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                <FormItem className="space-y-4">
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="grid md:grid-cols-2 gap-4"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0 bg-background/50 p-4 border border-border rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
                        <FormControl>
                          <RadioGroupItem value="btc" />
                        </FormControl>
                        <FormLabel className="font-bold cursor-pointer flex items-center gap-2">
                          <Bitcoin className="h-5 w-5 text-primary" /> Bitcoin
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0 bg-background/50 p-4 border border-border rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
                        <FormControl>
                          <RadioGroupItem value="gift_card" />
                        </FormControl>
                        <FormLabel className="font-bold cursor-pointer flex items-center gap-2">
                          <CreditCard className="h-5 w-5 text-primary" /> Gift Card
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )} />

              {paymentMethod === "btc" && (
                <div className="space-y-6 pt-4 border-t border-border/50 animate-in fade-in">
                  <div className="bg-secondary/20 p-4 rounded-xl space-y-4">
                    <p className="text-sm text-muted-foreground">Please send exactly <strong className="text-foreground">${subtotal.toFixed(2)}</strong> worth of BTC to the address below.</p>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={settings?.btcAddress || "Loading..."} className="font-mono text-sm bg-background/80" />
                      <Button type="button" variant="outline" size="icon" onClick={handleCopyBtc}>
                        {copied ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  <FormField control={form.control} name="txid" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">Transaction ID (TXID)</FormLabel>
                      <FormControl><Input {...field} placeholder="Enter your BTC transaction ID" className="font-mono bg-background/50" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}

              {paymentMethod === "gift_card" && (
                <div className="space-y-6 pt-4 border-t border-border/50 animate-in fade-in">
                  <FormField control={form.control} name="giftCardCode" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">Gift Card Code</FormLabel>
                      <FormControl><Input {...field} placeholder="Enter 16-digit code" className="font-mono uppercase bg-background/50" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}

              {/* Proof Upload (For both) */}
              <div className="pt-4 border-t border-border/50">
                <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground mb-3 block">Payment Proof (Optional but recommended)</FormLabel>
                <div className="flex items-center gap-4">
                  <label className="cursor-pointer">
                    <div className={`flex items-center justify-center gap-2 px-4 h-12 rounded-md border border-dashed border-primary/50 hover:bg-primary/10 transition-colors ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                      <UploadCloud className="h-4 w-4 text-primary" />
                      <span className="text-sm font-bold uppercase tracking-wider">{uploading ? 'Uploading...' : 'Upload Image'}</span>
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                  </label>
                  {proofPreview && (
                    <div className="h-12 w-12 rounded bg-secondary overflow-hidden">
                      <img src={proofPreview} alt="Proof" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-card p-6 rounded-2xl border border-border/50 sticky top-24">
              <h2 className="text-xl font-bold uppercase tracking-tight mb-6">Order Summary</h2>
              
              <div className="space-y-4 mb-6">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="h-16 w-16 bg-secondary/50 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                      {item.product.imageUrl && <img src={item.product.imageUrl} alt={item.product.name} className="h-full w-full object-cover" />}
                    </div>
                    <div className="flex-1 flex flex-col justify-center">
                      <p className="font-bold text-sm line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <div className="font-mono text-sm font-bold flex items-center">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-border/50 pt-4 mb-6 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground uppercase tracking-widest text-xs">Subtotal</span>
                  <span className="font-mono">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground uppercase tracking-widest text-xs">Shipping</span>
                  <span className="font-mono uppercase text-xs">Free</span>
                </div>
                <div className="border-t border-border/50 pt-4 mt-2 flex justify-between">
                  <span className="font-bold uppercase tracking-widest">Total</span>
                  <span className="font-mono font-bold text-xl text-primary">${subtotal.toFixed(2)}</span>
                </div>
              </div>

              <Button 
                type="submit"
                className="w-full h-14 text-base font-bold tracking-widest uppercase hover:shadow-[0_0_20px_rgba(var(--primary),0.4)] transition-all"
                disabled={createOrder.isPending}
              >
                {createOrder.isPending ? "Processing..." : "Place Order"}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
