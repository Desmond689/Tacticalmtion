import { useState } from "react";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useUploadFile } from "@workspace/api-client-react";
import { Product } from "@workspace/api-client-react/api.schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Image as ImageIcon } from "lucide-react";
import { fileToBase64 } from "@/lib/file-utils";

const productSchema = z.object({
  name: z.string().min(1, "Name required"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be positive"),
  stock: z.coerce.number().min(0, "Stock must be positive"),
  category: z.string().min(1, "Category required"),
  imageUrl: z.string().optional(),
  isFeatured: z.boolean().default(false),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function AdminProducts() {
  const { data: products, isLoading } = useListProducts({ query: { queryKey: ["/api/products"] } });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const uploadFile = useUploadFile();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "", description: "", price: 0, stock: 0, category: "", imageUrl: "", isFeatured: false,
    }
  });

  const openNewDialog = () => {
    setEditingProduct(null);
    form.reset({ name: "", description: "", price: 0, stock: 0, category: "", imageUrl: "", isFeatured: false });
    setIsDialogOpen(true);
  };

  const openEditDialog = (p: Product) => {
    setEditingProduct(p);
    form.reset({
      name: p.name, description: p.description || "", price: p.price, stock: p.stock, 
      category: p.category, imageUrl: p.imageUrl || "", isFeatured: p.isFeatured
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
      toast({ title: "Image uploaded" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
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
          }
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
          }
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure?")) {
      deleteProduct.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/products"] });
          toast({ title: "Product deleted" });
        }
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight">Products</h1>
          <p className="text-muted-foreground">Manage store inventory.</p>
        </div>
        <Button onClick={openNewDialog} className="font-bold tracking-widest uppercase">
          <Plus className="mr-2 h-4 w-4" /> Add Product
        </Button>
      </div>

      <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/20">
            <TableRow>
              <TableHead className="w-[80px]">Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : products?.map(p => (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="h-10 w-10 bg-secondary rounded overflow-hidden flex items-center justify-center">
                    {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-4 w-4 text-muted-foreground" />}
                  </div>
                </TableCell>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell className="uppercase tracking-widest text-[10px] font-bold">{p.category}</TableCell>
                <TableCell className="font-mono">${p.price.toFixed(2)}</TableCell>
                <TableCell className="font-mono">{p.stock}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openEditDialog(p)}><Edit2 className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl bg-card border-border/50">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-widest">{editingProduct ? "Edit Product" : "New Product"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({field}) => (
                  <FormItem className="col-span-2"><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="price" render={({field}) => (
                  <FormItem><FormLabel>Price ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="stock" render={({field}) => (
                  <FormItem><FormLabel>Stock</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="category" render={({field}) => (
                  <FormItem><FormLabel>Category</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <div className="space-y-2">
                  <FormLabel>Image</FormLabel>
                  <div className="flex items-center gap-4">
                    {form.watch("imageUrl") && <div className="h-10 w-10 bg-secondary rounded overflow-hidden"><img src={form.watch("imageUrl")} className="h-full w-full object-cover" /></div>}
                    <Input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} className="bg-background" />
                  </div>
                </div>
                <FormField control={form.control} name="description" render={({field}) => (
                  <FormItem className="col-span-2"><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <FormField control={form.control} name="isFeatured" render={({field}) => (
                  <FormItem className="col-span-2 flex flex-row items-center justify-between rounded-lg border border-border/50 p-4">
                    <div className="space-y-0.5"><FormLabel className="text-base font-bold uppercase tracking-widest">Featured</FormLabel></div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )} />
              </div>
              <Button type="submit" className="w-full font-bold tracking-widest uppercase mt-4" disabled={createProduct.isPending || updateProduct.isPending || uploading}>
                {editingProduct ? "Save Changes" : "Create Product"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
