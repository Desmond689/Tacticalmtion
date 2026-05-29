import { useGetSettings, useUpdateSettings, useUploadFile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { fileToBase64 } from "@/lib/file-utils";
import { Upload, X, Bitcoin, CreditCard } from "lucide-react";

const settingsSchema = z.object({
  siteName: z.string().min(1, "Site name is required"),
  logoUrl: z.string().optional(),
  btcAddress: z.string().min(1, "BTC Address is required"),
  footerText: z.string().min(1, "Footer text is required"),
  contactEmail: z.string().email("Invalid email"),
  contactPhone: z.string().min(1, "Phone is required"),
  contactAddress: z.string().optional(),
  btcEnabled: z.boolean().default(true),
  giftCardEnabled: z.boolean().default(true),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettings() {
  const { data: settings, isLoading } = useGetSettings({ query: { queryKey: ["/api/settings"] } });
  const updateSettings = useUpdateSettings();
  const uploadFile = useUploadFile();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>("");

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      siteName: "",
      logoUrl: "",
      btcAddress: "",
      footerText: "",
      contactEmail: "",
      contactPhone: "",
      contactAddress: "",
      btcEnabled: true,
      giftCardEnabled: true,
    },
  });

  useEffect(() => {
    if (settings) {
      const vals = {
        siteName: settings.siteName,
        logoUrl: settings.logoUrl || "",
        btcAddress: settings.btcAddress,
        footerText: settings.footerText,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        contactAddress: settings.contactAddress || "",
        btcEnabled: (settings as any).btcEnabled ?? true,
        giftCardEnabled: (settings as any).giftCardEnabled ?? true,
      };
      form.reset(vals);
      setLogoPreview(settings.logoUrl || "");
    }
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "assets" } });
      form.setValue("logoUrl", result.url);
      setLogoPreview(result.url);
      toast({ title: "Logo uploaded" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const removeLogo = () => {
    form.setValue("logoUrl", "");
    setLogoPreview("");
  };

  const onSubmit = (data: SettingsFormValues) => {
    updateSettings.mutate(
      { data: data as any },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
          toast({ title: "Settings saved successfully" });
        },
        onError: () => toast({ title: "Save failed", variant: "destructive" }),
      }
    );
  };

  if (isLoading) return <div className="py-12 text-center text-muted-foreground">Loading settings...</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Store Settings</h1>
        <p className="text-muted-foreground text-sm">Configure your store's global settings.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

          {/* Branding */}
          <div className="bg-card border border-border/50 rounded-xl p-6 space-y-5">
            <h2 className="font-bold text-primary border-b border-border/50 pb-3">Branding</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField control={form.control} name="siteName" render={({ field }) => (
                <FormItem>
                  <FormLabel>Site Name</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="space-y-2">
                <label className="text-sm font-medium">Logo</label>
                {logoPreview ? (
                  <div className="flex items-center gap-3">
                    <img src={logoPreview} alt="Logo" className="h-12 w-auto object-contain rounded border border-border bg-secondary p-1" />
                    <Button type="button" variant="outline" size="icon" onClick={removeLogo} className="h-8 w-8">
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <div className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-primary/40 hover:bg-primary/5 transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                      <Upload className="h-4 w-4 text-primary" />
                      <span className="text-sm text-muted-foreground">{uploading ? "Uploading..." : "Upload logo"}</span>
                    </div>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploading} />
                  </label>
                )}
              </div>

              <FormField control={form.control} name="footerText" render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Footer Brand Text</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g. TACTICALMOTION" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
          </div>

          {/* Payment Methods */}
          <div className="bg-card border border-border/50 rounded-xl p-6 space-y-5">
            <h2 className="font-bold text-primary border-b border-border/50 pb-3">Payment Methods</h2>

            <FormField control={form.control} name="btcEnabled" render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border/50 p-4">
                <div className="flex items-center gap-3">
                  <Bitcoin className="h-5 w-5 text-orange-400" />
                  <div>
                    <FormLabel className="text-base font-semibold cursor-pointer">Bitcoin (BTC)</FormLabel>
                    <p className="text-xs text-muted-foreground">Allow customers to pay with Bitcoin</p>
                  </div>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )} />

            <FormField control={form.control} name="btcAddress" render={({ field }) => (
              <FormItem>
                <FormLabel>Bitcoin Wallet Address</FormLabel>
                <FormControl><Input className="font-mono text-sm" {...field} placeholder="bc1q..." /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="giftCardEnabled" render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border/50 p-4">
                <div className="flex items-center gap-3">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <div>
                    <FormLabel className="text-base font-semibold cursor-pointer">Gift Cards</FormLabel>
                    <p className="text-xs text-muted-foreground">Allow customers to pay with gift cards</p>
                  </div>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )} />
          </div>

          {/* Contact */}
          <div className="bg-card border border-border/50 rounded-xl p-6 space-y-5">
            <h2 className="font-bold text-primary border-b border-border/50 pb-3">Contact Info</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField control={form.control} name="contactEmail" render={({ field }) => (
                <FormItem>
                  <FormLabel>Support Email</FormLabel>
                  <FormControl><Input type="email" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="contactPhone" render={({ field }) => (
                <FormItem>
                  <FormLabel>Support Phone</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="contactAddress" render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Physical Address (Optional)</FormLabel>
                  <FormControl><Textarea {...field} className="resize-none h-20" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full font-bold"
            disabled={updateSettings.isPending || uploading}
          >
            {updateSettings.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
