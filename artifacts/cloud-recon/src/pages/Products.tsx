import { useState, useMemo } from "react";
import { useListProducts, useGetCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Filter, X } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

export default function Products() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 300);

  const { data: products, isLoading: isLoadingProducts } = useListProducts({
    search: debouncedSearch || undefined,
    category: selectedCategory || undefined,
  });

  const { data: categories, isLoading: isLoadingCategories } = useGetCategories();

  const handleClearFilters = () => {
    setSearch("");
    setSelectedCategory(null);
  };

  const hasFilters = search || selectedCategory;

  return (
    <div className="container max-w-screen-2xl py-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Mobile Filters */}
        <div className="md:hidden flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search equipment..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-12 bg-card border-border/50 focus-visible:ring-primary"
            />
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="h-12 w-12 shrink-0 border-border/50">
                <Filter className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="uppercase tracking-widest text-left">Filters</SheetTitle>
              </SheetHeader>
              <div className="py-6 flex flex-col gap-6">
                <div>
                  <h4 className="font-semibold mb-3 uppercase tracking-wider text-xs text-muted-foreground">Categories</h4>
                  <div className="flex flex-col gap-2">
                    <Button 
                      variant={selectedCategory === null ? "default" : "ghost"} 
                      className="justify-start w-full"
                      onClick={() => setSelectedCategory(null)}
                    >
                      All Categories
                    </Button>
                    {categories?.map((cat) => (
                      <Button 
                        key={cat}
                        variant={selectedCategory === cat ? "default" : "ghost"} 
                        className="justify-start w-full uppercase tracking-wider text-xs"
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </Button>
                    ))}
                  </div>
                </div>
                {hasFilters && (
                  <Button variant="destructive" onClick={handleClearFilters} className="w-full">
                    Clear Filters
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop Sidebar Filters */}
        <div className="hidden md:block w-64 shrink-0">
          <div className="sticky top-24 space-y-8">
            <div>
              <h3 className="text-xl font-bold uppercase tracking-tight mb-4">Search</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Find hardware..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 bg-card border-border/50 focus-visible:ring-primary"
                />
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold uppercase tracking-tight mb-4">Categories</h3>
              <ScrollArea className="h-[400px] pr-4">
                <div className="flex flex-col gap-1">
                  <Button 
                    variant={selectedCategory === null ? "secondary" : "ghost"} 
                    className="justify-start uppercase tracking-wider text-xs font-bold"
                    onClick={() => setSelectedCategory(null)}
                  >
                    All Categories
                  </Button>
                  {isLoadingCategories ? (
                    <div className="space-y-2 mt-2">
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  ) : (
                    categories?.map((cat) => (
                      <Button 
                        key={cat}
                        variant={selectedCategory === cat ? "secondary" : "ghost"} 
                        className={`justify-start uppercase tracking-wider text-xs font-bold ${selectedCategory === cat ? "bg-primary/20 text-primary hover:bg-primary/30" : ""}`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </Button>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>

            {hasFilters && (
              <Button variant="outline" onClick={handleClearFilters} className="w-full uppercase tracking-widest text-xs">
                <X className="mr-2 h-4 w-4" /> Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-3xl font-bold uppercase tracking-tighter">
              {selectedCategory || "All Equipment"}
            </h1>
            <Badge variant="outline" className="font-mono">
              {products?.length || 0} ITEMS
            </Badge>
          </div>

          {isLoadingProducts ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="aspect-square w-full rounded-xl" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : products?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center border border-border border-dashed rounded-xl bg-card/30">
              <div className="h-16 w-16 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-bold uppercase tracking-tight mb-2">No items found</h2>
              <p className="text-muted-foreground mb-6">Try adjusting your filters or search terms.</p>
              {hasFilters && (
                <Button onClick={handleClearFilters} className="uppercase tracking-widest font-bold">
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {products?.map((product, i) => (
                <div 
                  key={product.id}
                  className="animate-in fade-in slide-in-from-bottom-8 fill-mode-both"
                  style={{ animationDelay: `${(i % 8) * 50}ms` }}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
