import { useGetSettings, useUpdateSettings, useUploadFile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { fileToBase64 } from "@/lib/file-utils";

const settingsSchema = z.object({
  siteName: z.string().min(1, "Site name is required"),
  logoUrl: z.string().optional(),
  btcAddress: z.string().min(1, "BTC Address is required"),
  footerText: z.string().min(1, "Footer text is required"),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(1, "Phone is required"),
  contactAddress: z.string().optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettings() {
  const { data: settings, isLoading } = useGetSettings({ query: { queryKey: ["/api/settings"] } });
  const updateSettings = useUpdateSettings();
  const uploadFile = useUploadFile();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      siteName: "", logoUrl: "", btcAddress: "", footerText: "", contactEmail: "", contactPhone: "", contactAddress: "",
    }
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        siteName: settings.siteName,
        logoUrl: settings.logoUrl || "",
        btcAddress: settings.btcAddress,
        footerText: settings.footerText,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        contactAddress: settings.contactAddress || "",
      });
    }
  }, [settings, form]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "assets" } });
      form.setValue("logoUrl", result.url);
      toast({ title: "Logo uploaded" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = (data: SettingsFormValues) => {
    updateSettings.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
          toast({ title: "Settings updated successfully" });
        }
      }
    );
  };

  if (isLoading) return <div className="py-12">Loading settings...</div>;

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold uppercase tracking-tight">Store Settings</h1>
        <p className="text-muted-foreground">Configure global store parameters.</p>
      </div>

      <div className="bg-card border border-border/50 p-8 rounded-2xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            
            <div className="space-y-4">
              <h2 className="font-bold uppercase tracking-widest text-primary border-b border-border/50 pb-2">Branding</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <FormField control={form.control} name="siteName" render={({field}) => (
                  <FormItem><FormLabel className="uppercase text-xs tracking-widest">Site Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <div className="space-y-2">
                  <FormLabel className="uppercase text-xs tracking-widest">Logo</FormLabel>
                  <div className="flex items-center gap-4">
                    {form.watch("logoUrl") && <div className="h-10 w-auto bg-secondary p-1 rounded"><img src={form.watch("logoUrl")} className="h-full w-auto object-contain" /></div>}
                    <Input type="file" accept="image/*" onChange={handleLogoUpload} disabled={uploading} className="bg-background cursor-pointer" />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-bold uppercase tracking-widest text-primary border-b border-border/50 pb-2">Payments</h2>
              <FormField control={form.control} name="btcAddress" render={({field}) => (
                <FormItem><FormLabel className="uppercase text-xs tracking-widest">Bitcoin Wallet Address</FormLabel><FormControl><Input className="font-mono" {...field} /></FormControl><FormMessage/></FormItem>
              )} />
            </div>

            <div className="space-y-4">
              <h2 className="font-bold uppercase tracking-widest text-primary border-b border-border/50 pb-2">Contact & Footer</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <FormField control={form.control} name="contactEmail" render={({field}) => (
                  <FormItem><FormLabel className="uppercase text-xs tracking-widest">Support Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="contactPhone" render={({field}) => (
                  <FormItem><FormLabel className="uppercase text-xs tracking-widest">Support Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="contactAddress" render={({field}) => (
                  <FormItem className="col-span-2"><FormLabel className="uppercase text-xs tracking-widest">Physical Address (Optional)</FormLabel><FormControl><Textarea {...field} className="resize-none" /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="footerText" render={({field}) => (
                  <FormItem className="col-span-2"><FormLabel className="uppercase text-xs tracking-widest">Footer About Text</FormLabel><FormControl><Textarea {...field} className="resize-none h-24" /></FormControl><FormMessage/></FormItem>
                )} />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full font-bold uppercase tracking-widest" disabled={updateSettings.isPending || uploading}>
              {updateSettings.isPending ? "Saving..." : "Save Settings"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
