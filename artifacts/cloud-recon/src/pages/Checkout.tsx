import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useGetCart, useGetSettings, useCreateOrder, useUploadFile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, UploadCloud, CheckCircle2, Bitcoin, CreditCard, X, Link as LinkIcon } from "lucide-react";
import { fileToBase64 } from "@/lib/file-utils";

const checkoutSchema = z.object({
  shippingName: z.string().min(2, "Full name is required"),
  shippingAddress: z.string().min(5, "Address is required"),
  shippingCity: z.string().min(2, "City/State/Zip is required"),
  shippingCountry: z.string().min(2, "Country is required"),
  notes: z.string().optional(),
  paymentMethod: z.enum(["btc", "gift_card"]),
  txid: z.string().optional(),
  giftCardCode: z.string().optional(),
  proofImageUrl: z.string().min(1, "Payment proof is required before placing order"),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: cartItems, isLoading: cartLoading } = useGetCart({ query: { queryKey: ["/api/cart"] } });
  const { data: settings } = useGetSettings({ query: { queryKey: ["/api/settings"] } });
  const createOrder = useCreateOrder();
  const uploadFile = useUploadFile();

  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState<string>("");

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

  const handleCopyBtc = () => {
    if (settings?.btcAddress) {
      navigator.clipboard.writeText(settings.btcAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      toast({ title: "Copied!", description: "BTC address copied to clipboard." });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      setProofFileName(file.name);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "proofs" } });
      form.setValue("proofImageUrl", result.url);
      setProofPreview(result.url);
      toast({ title: "Proof uploaded successfully" });
    } catch {
      toast({ title: "Upload failed", description: "Could not upload file.", variant: "destructive" });
      setProofFileName("");
    } finally {
      setUploading(false);
    }
  };

  const removeProof = () => {
    form.setValue("proofImageUrl", "");
    setProofPreview(null);
    setProofFileName("");
  };

  const onSubmit = (data: CheckoutFormValues) => {
    createOrder.mutate(
      { data },
      {
        onSuccess: (order) => {
          queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
          toast({ title: "Order placed!", description: "Your order has been submitted successfully." });
          setLocation(`/orders/${order.id}`);
        },
        onError: (err: any) => {
          toast({
            title: "Checkout failed",
            description: err?.data?.error || "Could not place your order. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  if (cartLoading) return <div className="container py-20 text-center text-muted-foreground">Loading cart...</div>;

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="container py-20 text-center">
        <p className="text-muted-foreground mb-4">Your cart is empty.</p>
        <Button onClick={() => setLocation("/products")}>Go Shopping</Button>
      </div>
    );
  }

  const btcEnabled = settings?.btcEnabled ?? true;
  const giftCardEnabled = settings?.giftCardEnabled ?? true;

  return (
    <div className="container max-w-6xl py-10">
      <h1 className="text-3xl font-bold tracking-tight mb-8">Checkout</h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid lg:grid-cols-3 gap-8">

          <div className="lg:col-span-2 space-y-6">
            {/* Shipping */}
            <div className="bg-card p-6 rounded-2xl border border-border/50 space-y-4">
              <h2 className="text-lg font-bold">Shipping Information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="shippingName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl><Input {...field} placeholder="John Doe" className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shippingCountry" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country</FormLabel>
                    <FormControl><Input {...field} placeholder="United States" className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shippingAddress" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Street Address</FormLabel>
                    <FormControl><Input {...field} placeholder="123 Main St" className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shippingCity" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>City / State / Zip</FormLabel>
                    <FormControl><Input {...field} placeholder="New York, NY 10001" className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Order Notes (Optional)</FormLabel>
                    <FormControl><Textarea {...field} className="bg-background/50 resize-none h-20" placeholder="Any special delivery instructions..." /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-card p-6 rounded-2xl border border-border/50 space-y-5">
              <h2 className="text-lg font-bold">Payment Method</h2>

              <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <RadioGroup onValueChange={field.onChange} value={field.value} className="grid sm:grid-cols-2 gap-3">
                      {btcEnabled && (
                        <label
                          className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${field.value === "btc" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
                        >
                          <RadioGroupItem value="btc" />
                          <Bitcoin className="h-5 w-5 text-orange-400" />
                          <span className="font-semibold">Bitcoin (BTC)</span>
                        </label>
                      )}
                      {giftCardEnabled && (
                        <label
                          className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${field.value === "gift_card" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
                        >
                          <RadioGroupItem value="gift_card" />
                          <CreditCard className="h-5 w-5 text-primary" />
                          <span className="font-semibold">Gift Card</span>
                        </label>
                      )}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              {/* BTC payment details */}
              {paymentMethod === "btc" && btcEnabled && (
                <div className="space-y-4 pt-2 border-t border-border/50">
                  <div className="bg-secondary/20 p-4 rounded-xl space-y-3">
                    <p className="text-sm font-semibold">Send payment to this Bitcoin address:</p>
                    <p className="text-xs text-muted-foreground">
                      Amount: <strong className="text-foreground">${subtotal.toFixed(2)}</strong> worth of BTC
                    </p>
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={settings?.btcAddress || "Loading..."}
                        className="font-mono text-xs bg-background/60 select-all"
                      />
                      <Button type="button" variant="outline" size="icon" onClick={handleCopyBtc} className="shrink-0">
                        {copied ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">After sending, enter your transaction ID below and upload a screenshot of the payment.</p>
                  </div>

                  <FormField control={form.control} name="txid" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Transaction ID (TXID) — Optional</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Paste your BTC transaction ID here" className="font-mono bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}

              {/* Gift card payment details */}
              {paymentMethod === "gift_card" && giftCardEnabled && (
                <div className="space-y-4 pt-2 border-t border-border/50">
                  <FormField control={form.control} name="giftCardCode" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gift Card Code</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter your gift card code" className="font-mono uppercase bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}

              {/* Payment proof upload */}
              <div className="pt-2 border-t border-border/50 space-y-3">
                <label className="text-sm font-medium block">
                  Payment Proof <span className="text-destructive">*</span>
                  <span className="text-xs text-muted-foreground ml-2">(Required before placing order)</span>
                </label>
                <p className="text-xs text-muted-foreground">Upload a screenshot of your payment to speed up verification.</p>

                {proofPreview ? (
                  <div className="space-y-3">
                    <div className="relative inline-block">
                      <img src={proofPreview} alt="Payment proof" className="h-32 w-auto max-w-xs rounded-lg border border-border object-contain bg-secondary" />
                      <button
                        type="button"
                        onClick={removeProof}
                        className="absolute -top-2 -right-2 h-6 w-6 bg-destructive text-white rounded-full flex items-center justify-center hover:bg-destructive/80"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">{proofFileName} — <button type="button" onClick={removeProof} className="text-destructive hover:underline">Remove</button></p>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-primary/40 hover:bg-primary/5 transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                      <UploadCloud className="h-5 w-5 text-primary shrink-0" />
                      <span className="text-sm text-muted-foreground">{uploading ? "Uploading..." : "Upload payment screenshot or receipt"}</span>
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Order summary */}
          <div className="lg:col-span-1">
            <div className="bg-card p-6 rounded-2xl border border-border/50 sticky top-24">
              <h2 className="text-lg font-bold mb-5">Order Summary</h2>

              <div className="space-y-3 mb-5">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="h-14 w-14 bg-secondary/50 rounded-lg shrink-0 overflow-hidden flex items-center justify-center">
                      {item.product.imageUrl && (
                        <img src={item.product.imageUrl} alt={item.product.name} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <div className="font-mono text-sm font-bold flex items-center shrink-0">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-border/50 pt-4 mb-5 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-green-400 font-semibold text-xs">FREE</span>
                </div>
                <div className="border-t border-border/50 pt-3 mt-1 flex justify-between">
                  <span className="font-bold">Total</span>
                  <span className="font-mono font-bold text-xl text-primary">${subtotal.toFixed(2)}</span>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-13 text-base font-bold"
                disabled={createOrder.isPending || uploading || !proofPreview}
              >
                {createOrder.isPending ? "Placing order..." : 
                 !proofPreview ? "Upload Payment Proof to Continue" : 
                 "Place Order"}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3">Your order will be reviewed once payment is confirmed.</p>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
