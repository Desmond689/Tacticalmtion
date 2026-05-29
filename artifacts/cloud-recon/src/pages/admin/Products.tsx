import { useState } from "react";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useUploadFile } from "@workspace/api-client-react";
import { Product } from "@workspace/api-client-react/api.schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Image as ImageIcon, Upload, X } from "lucide-react";
import { fileToBase64 } from "@/lib/file-utils";

const productSchema = z.object({
  name: z.string().min(1, "Name required"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be positive"),
  stock: z.coerce.number().min(0, "Stock must be 0 or more"),
  category: z.string().min(1, "Category required"),
  imageUrl: z.string().optional(),
  isFeatured: z.boolean().default(false),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function AdminProducts() {
  const { data: products, isLoading } = useListProducts(undefined, { query: { queryKey: ["/api/products"] } });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const uploadFile = useUploadFile();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { name: "", description: "", price: 0, stock: 0, category: "", imageUrl: "", isFeatured: false },
  });

  const openNewDialog = () => {
    setEditingProduct(null);
    setImagePreview("");
    form.reset({ name: "", description: "", price: 0, stock: 0, category: "", imageUrl: "", isFeatured: false });
    setIsDialogOpen(true);
  };

  const openEditDialog = (p: Product) => {
    setEditingProduct(p);
    setImagePreview(p.imageUrl || "");
    form.reset({
      name: p.name,
      description: p.description || "",
      price: p.price,
      stock: p.stock,
      category: p.category,
      imageUrl: p.imageUrl || "",
      isFeatured: p.isFeatured,
    });
    setIsDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const base64 = await fileToBase64(file);
      const result = await uploadFile.mutateAsync({ data: { data: base64, folder: "products" } });
      form.setValue("imageUrl", result.url);
      setImagePreview(result.url);
      toast({ title: "Image uploaded successfully" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    form.setValue("imageUrl", "");
    setImagePreview("");
  };

  const onSubmit = (data: ProductFormValues) => {
    if (editingProduct) {
      updateProduct.mutate(
        { id: editingProduct.id, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/products"] });
            setIsDialogOpen(false);
            toast({ title: "Product updated" });
          },
          onError: () => toast({ title: "Update failed", variant: "destructive" }),
        }
      );
    } else {
      createProduct.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/products"] });
            setIsDialogOpen(false);
            toast({ title: "Product created" });
          },
          onError: () => toast({ title: "Create failed", variant: "destructive" }),
        }
      );
    }
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Delete "${name}"? This cannot be undone.`)) {
      deleteProduct.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/products"] });
            toast({ title: "Product deleted" });
          },
          onError: () => toast({ title: "Delete failed", variant: "destructive" }),
        }
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground text-sm">Manage your store inventory.</p>
        </div>
        <Button onClick={openNewDialog} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Product
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading products...</div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-card border border-border/50 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-secondary/30 border-b border-border/50">
                <tr>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground w-16">Image</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Name</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Category</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Price</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Stock</th>
                  <th className="text-right p-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {products?.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4">
                      <div className="h-10 w-10 bg-secondary rounded-lg overflow-hidden flex items-center justify-center">
                        {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </td>
                    <td className="p-4 font-medium">{p.name}</td>
                    <td className="p-4">
                      <Badge variant="secondary" className="text-xs">{p.category}</Badge>
                    </td>
                    <td className="p-4 font-mono font-bold text-primary">${p.price.toFixed(2)}</td>
                    <td className="p-4 font-mono">{p.stock}</td>
                    <td className="p-4 text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(p)} className="mr-1">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(p.id, p.name)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {products?.map((p) => (
              <div key={p.id} className="bg-card border border-border/50 rounded-xl p-4 flex items-center gap-4">
                <div className="h-14 w-14 bg-secondary rounded-lg overflow-hidden flex items-center justify-center shrink-0">
                  {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.category}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="font-mono font-bold text-primary text-sm">${p.price.toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground">Stock: {p.stock}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => openEditDialog(p)} className="h-8 w-8">
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(p.id, p.name)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl bg-card border-border/50 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Edit Product" : "Add New Product"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Product Name</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g. Cloud Recon Pro Kit" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price ($)</FormLabel>
                    <FormControl><Input type="number" step="0.01" min="0" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="stock" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock Quantity</FormLabel>
                    <FormControl><Input type="number" min="0" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Category</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g. Starter Kits, Mods, E-Liquids" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="sm:col-span-2 space-y-2">
                  <label className="text-sm font-medium">Product Image</label>
                  {imagePreview ? (
                    <div className="relative inline-block">
                      <img src={imagePreview} alt="Preview" className="h-24 w-24 object-cover rounded-lg border border-border" />
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute -top-2 -right-2 h-6 w-6 bg-destructive text-white rounded-full flex items-center justify-center hover:bg-destructive/80"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <div className={`flex items-center gap-2 px-4 py-3 rounded-lg border border-dashed border-primary/40 hover:bg-primary/5 transition-colors w-full ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                        <Upload className="h-4 w-4 text-primary" />
                        <span className="text-sm text-muted-foreground">{uploading ? "Uploading..." : "Click to upload image from device"}</span>
                      </div>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                    </label>
                  )}
                </div>

                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea {...field} className="resize-none h-24" placeholder="Product description..." /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="isFeatured" render={({ field }) => (
                  <FormItem className="sm:col-span-2 flex flex-row items-center justify-between rounded-lg border border-border/50 p-4">
                    <div>
                      <FormLabel className="text-base font-semibold">Featured Product</FormLabel>
                      <p className="text-sm text-muted-foreground">Show on homepage featured section</p>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={createProduct.isPending || updateProduct.isPending || uploading}
                >
                  {editingProduct ? "Save Changes" : "Create Product"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
