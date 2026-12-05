"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  AlertTriangle, 
  Pencil, 
  Plus, 
  Trash2, 
  X, 
  UploadCloud, 
  Sparkles, 
  ImageIcon, 
  Search,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  Star,
  Check,
  Tag,
  Palette,
  Ruler,
  Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { uploadProductImage } from "@/lib/admin";
import { categoriesQuery, slugify, taka, type Product } from "@/lib/store";
import { parseSizeChart, productCategoriesQuery, serializeSizeChart, type SizeChartRow } from "@/lib/catalog";
import { SizeChartEditor } from "@/components/admin/SizeChartEditor";
import { inventoryStatus, validInventory } from "@/lib/inventory";
import { MediaGalleryModal } from "@/components/admin/MediaGalleryModal";
import { PhotoEditorModal } from "@/components/admin/PhotoEditorModal";
import { DragDropUpload } from "@/components/admin/DragDropUpload";

type Draft = {
  id?: string;
  name: string;
  description: string;
  category_id: string;
  extra_category_ids: string[];
  price: string;
  sale_price: string;
  sizes: string;
  colors: string;
  images: string[];
  stock: string;
  low_stock_threshold: string;
  featured: boolean;
  active: boolean;
  size_chart: SizeChartRow[] | null; // null = use category default
};

const empty: Draft = {
  name: "",
  description: "",
  category_id: "",
  extra_category_ids: [],
  price: "",
  sale_price: "",
  sizes: "S,M,L,XL,XXL",
  colors: "",
  images: [],
  stock: "100",
  low_stock_threshold: "10",
  featured: false,
  active: true,
  size_chart: null,
};

const LIFESTYLE_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "Free Size"];
const NUMERIC_WAIST_SIZES = ["28", "30", "32", "34", "36", "38"];

const LIFESTYLE_COLORS = [
  { name: "Deep Teal", hex: "#00333D", textColor: "#E6FFFF" },
  { name: "Icy Mint", hex: "#E6FFFF", textColor: "#00333D" },
  { name: "Midnight Black", hex: "#111111", textColor: "#ffffff" },
  { name: "Crisp White", hex: "#FFFFFF", textColor: "#111111" },
  { name: "Classic Navy", hex: "#1B2A4A", textColor: "#ffffff" },
  { name: "Slate Grey", hex: "#5A6577", textColor: "#ffffff" },
  { name: "Olive Green", hex: "#4A5D4E", textColor: "#ffffff" },
  { name: "Pastel Mint", hex: "#A8E6CF", textColor: "#00333D" },
  { name: "Warm Beige", hex: "#D8C7B5", textColor: "#111111" },
  { name: "Burgundy", hex: "#6B1D2F", textColor: "#ffffff" },
];

const FABRIC_SNIPPETS = [
  "100% Combed Cotton, 220 GSM heavyweight knit, bio-washed, pre-shrunk finish.",
  "Premium Pique Cotton 210 GSM, structured knit with anti-curl ribbed collar.",
  "French Terry Cotton 280 GSM, moisture-absorbent loopback interior, relaxed drape.",
  "Luxury Linen Blend, breathable loose weave with subtle natural slub texture.",
];

const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: pairs = [] } = useQuery(productCategoriesQuery);
  const { data: products = [] } = useQuery({
    queryKey: ["admin-products"],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [q, setQ] = useState("");
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [editingPhotoIndex, setEditingPhotoIndex] = useState<number | null>(null);
  // Quick per-product size chart editor (opens from the product card)
  const [chartTarget, setChartTarget] = useState<Product | null>(null);
  const [chartRows, setChartRows] = useState<SizeChartRow[] | null>(null);
  const [savingChart, setSavingChart] = useState(false);

  const low = products.filter((p) => inventoryStatus(p.stock, p.low_stock_threshold) === "low");
  const out = products.filter((p) => p.stock === 0);

  const visible = products.filter((p) => {
    const matchesStock = filter === "all" || (filter === "low" ? inventoryStatus(p.stock, p.low_stock_threshold) === "low" : p.stock === 0);
    const matchesCat =
      catFilter === "all" ||
      p.category_id === catFilter ||
      pairs.some((pc) => pc.product_id === p.id && pc.category_id === catFilter);
    const matchesSearch = !q || p.name.toLowerCase().includes(q.toLowerCase());
    return matchesStock && matchesCat && matchesSearch;
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product-categories"] });
  };

  const openChartEditor = (p: Product) => {
    setChartTarget(p);
    setChartRows(parseSizeChart(p.size_chart));
  };

  const saveQuickChart = async () => {
    if (!chartTarget) return;
    setSavingChart(true);
    const { error } = await supabase
      .from("products")
      .update({ size_chart: serializeSizeChart(chartRows) })
      .eq("id", chartTarget.id);
    setSavingChart(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Size chart saved for "${chartTarget.name}".`);
    setChartTarget(null);
    setChartRows(null);
    refresh();
  };

  const edit = (p: Product) =>
    setDraft({
      id: p.id,
      name: p.name,
      description: p.description,
      category_id: p.category_id ?? "",
      extra_category_ids: pairs.filter((pc) => pc.product_id === p.id && pc.category_id !== p.category_id).map((pc) => pc.category_id),
      price: String(p.price),
      sale_price: p.sale_price ? String(p.sale_price) : "",
      sizes: p.sizes.join(","),
      colors: p.colors.join(","),
      images: p.images,
      stock: String(p.stock),
      low_stock_threshold: String(p.low_stock_threshold),
      featured: p.featured,
      active: p.active,
      size_chart: parseSizeChart(p.size_chart),
    });

  const save = async () => {
    if (!draft) return;
    if (!draft.name.trim() || !Number(draft.price)) {
      toast.error("Name and price are required");
      return;
    }
    if (
      !draft.stock.trim() ||
      !draft.low_stock_threshold.trim() ||
      !validInventory(Number(draft.stock), Number(draft.low_stock_threshold))
    ) {
      toast.error("Stock and alert level must be whole numbers, zero or more");
      return;
    }
    setBusy(true);
    const row = {
      name: draft.name.trim(),
      description: draft.description,
      category_id: draft.category_id || null,
      price: Number(draft.price),
      sale_price: draft.sale_price ? Number(draft.sale_price) : null,
      sizes: csv(draft.sizes),
      colors: csv(draft.colors),
      images: draft.images,
      stock: Number(draft.stock) || 0,
      low_stock_threshold: Number(draft.low_stock_threshold),
      featured: draft.featured,
      active: draft.active,
      size_chart: serializeSizeChart(draft.size_chart),
    };
    let pid: string;
    if (draft.id) {
      const { error } = await supabase.from("products").update(row).eq("id", draft.id);
      if (error) {
        setBusy(false);
        toast.error(error.message);
        return;
      }
      pid = draft.id;
    } else {
      const { data: inserted, error } = await supabase
        .from("products")
        .insert({ ...row, slug: `${slugify(row.name)}-${Math.random().toString(36).slice(2, 6)}` })
        .select("id")
        .single();
      if (error || !inserted) {
        setBusy(false);
        toast.error(error?.message ?? "Insert failed");
        return;
      }
      pid = inserted.id;
    }

    // Sync additional-category junction rows (primary stays on products.category_id).
    const wanted = [...new Set(draft.extra_category_ids.filter((id) => id && id !== draft.category_id))];
    const { data: current, error: errCur } = await supabase
      .from("product_categories")
      .select("category_id")
      .eq("product_id", pid);
    if (errCur) {
      setBusy(false);
      toast.error(errCur.message);
      return;
    }
    const cur = (current ?? []).map((r) => r.category_id);
    const toAdd = wanted.filter((id) => !cur.includes(id));
    const toDel = cur.filter((id) => !wanted.includes(id));
    if (toAdd.length) {
      const { error } = await supabase
        .from("product_categories")
        .insert(toAdd.map((category_id) => ({ product_id: pid, category_id })));
      if (error) {
        setBusy(false);
        toast.error(error.message);
        return;
      }
    }
    if (toDel.length) {
      const { error } = await supabase
        .from("product_categories")
        .delete()
        .eq("product_id", pid)
        .in("category_id", toDel);
      if (error) {
        setBusy(false);
        toast.error(error.message);
        return;
      }
    }
    setBusy(false);
    toast.success("Saved");
    setDraft(null);
    refresh();
  };

  const del = async (p: Product) => {
    if (!confirm(`Delete ${p.name}?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    refresh();
  };

  const handleUploadFiles = async (files: File[]) => {
    if (!draft || files.length === 0) return;
    setBusy(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadProductImage(f, "products")));
      setDraft((d) => d && { ...d, images: [...d.images, ...urls] });
      toast.success(`Successfully uploaded ${urls.length} apparel photography file(s)!`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Size helper toggle
  const toggleSize = (size: string) => {
    if (!draft) return;
    const current = csv(draft.sizes);
    const next = current.includes(size)
      ? current.filter((s) => s !== size)
      : [...current, size];
    setDraft({ ...draft, sizes: next.join(",") });
  };

  // Additional-category chip toggle (primary is handled by the Category select)
  const toggleExtraCategory = (id: string) => {
    if (!draft) return;
    const next = draft.extra_category_ids.includes(id)
      ? draft.extra_category_ids.filter((c) => c !== id)
      : [...draft.extra_category_ids, id];
    setDraft({ ...draft, extra_category_ids: next });
  };

  // Color helper toggle
  const toggleColor = (colorName: string) => {
    if (!draft) return;
    const current = csv(draft.colors);
    const next = current.includes(colorName)
      ? current.filter((c) => c !== colorName)
      : [...current, colorName];
    setDraft({ ...draft, colors: next.join(",") });
  };

  // Move photo position
  const movePhoto = (from: number, to: number) => {
    if (!draft || to < 0 || to >= draft.images.length) return;
    const next = [...draft.images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setDraft({ ...draft, images: next });
  };

  // Set as primary cover
  const setAsCover = (idx: number) => {
    if (!draft || idx === 0) return;
    const next = [...draft.images];
    const [cover] = next.splice(idx, 1);
    next.unshift(cover);
    setDraft({ ...draft, images: next });
    toast.success("Set as main product cover photo!");
  };

  // Calculate discount percentage
  const calculateDiscount = () => {
    if (!draft || !draft.price || !draft.sale_price) return null;
    const reg = Number(draft.price);
    const sale = Number(draft.sale_price);
    if (reg > 0 && sale > 0 && sale < reg) {
      const pct = Math.round(((reg - sale) / reg) * 100);
      return `${pct}% OFF`;
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
              JxShoes Products
            </span>
          </div>
          <h1 className="text-4xl font-bold uppercase mt-1">Products &amp; Inventory</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage lifestyle apparel catalog, size curves, color palettes, and studio photography.
          </p>
        </div>
        <Button onClick={() => setDraft({ ...empty })} className="uppercase tracking-wider font-semibold text-xs h-9 px-4">
          <Plus className="mr-1.5 size-4" /> Add Product
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-y border-border py-4 text-sm bg-card px-4 rounded-lg">
        <strong className="text-primary font-bold">
          {products.reduce((sum, p) => sum + p.stock, 0)} Units In Stock
        </strong>
        <span className="text-muted-foreground">
          {low.length} Low Stock · {out.length} Sold Out
        </span>
        <div className="sm:ml-auto flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search by title..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-40 md:w-52 bg-muted/40 text-xs h-8"
          />
          <select
            aria-label="Filter category"
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs h-8 font-medium"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter inventory"
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs h-8 font-medium"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Inventory</option>
            <option value="low">Low Stock ({low.length})</option>
            <option value="out">Sold Out ({out.length})</option>
          </select>
        </div>
      </div>

      {(low.length > 0 || out.length > 0) && (
        <div role="alert" className="flex items-start gap-2 border-l-4 border-sale bg-sale/10 p-3.5 text-xs rounded-r-lg">
          <AlertTriangle className="size-4 shrink-0 text-sale mt-0.5" />
          <span>
            <strong className="font-bold text-sale">Apparel Restock Attention:</strong>{" "}
            {[...out, ...low].map((p) => `${p.name} (${p.stock} remaining)`).join(", ")}
          </span>
        </div>
      )}

      {/* Products Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((p) => (
          <div key={p.id} className="group flex min-w-0 gap-3.5 rounded-xl bg-card p-3.5 shadow-xs border border-border hover:border-primary/50 hover:shadow-md transition">
            <div className="relative aspect-[3/4] w-24 shrink-0 rounded-lg overflow-hidden bg-muted">
              <img src={p.images[0] || "/images/p-tee-teal.jpg"} alt="" className="size-full object-cover transition duration-300 group-hover:scale-105" />
              {p.sale_price && (
                <div className="absolute top-1 left-1 rounded bg-sale px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                  Sale
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm flex flex-col justify-between">
              <div>
                <p className="font-bold text-foreground truncate">{p.name}</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-extrabold text-primary text-base">
                    {taka(p.sale_price ?? p.price)}
                  </span>
                  {p.sale_price && (
                    <span className="text-muted-foreground line-through text-xs font-normal">
                      {taka(p.price)}
                    </span>
                  )}
                </div>

                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                  <p>
                    Stock: <strong className="text-foreground">{p.stock}</strong> units
                    {p.featured && <span className="ml-1 text-primary font-semibold">· Featured</span>}
                    {!p.active && <span className="ml-1 text-amber-600 font-semibold">· Draft</span>}
                    {parseSizeChart(p.size_chart) && (
                      <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-primary/10 px-1 py-px align-middle text-[9px] font-bold uppercase text-primary">
                        <Ruler className="size-2.5" /> Chart
                      </span>
                    )}
                  </p>
                  {p.sizes && p.sizes.length > 0 && (
                    <p className="truncate text-[11px]">
                      Sizes: {p.sizes.join(", ")}
                    </p>
                  )}
                </div>

                {inventoryStatus(p.stock, p.low_stock_threshold) !== "healthy" && (
                  <p
                    className={`mt-1.5 flex items-center gap-1 text-[11px] font-bold ${
                      p.stock === 0 ? "text-destructive" : "text-sale"
                    }`}
                  >
                    <AlertTriangle className="size-3" />
                    {p.stock === 0 ? "Sold out" : "Low stock warning"}
                  </p>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="h-7 text-xs font-semibold px-2.5" onClick={() => edit(p)}>
                  <Pencil className="size-3 mr-1" /> Edit Product
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs font-semibold px-2.5"
                  onClick={() => openChartEditor(p)}
                  title="Edit this product's size chart"
                >
                  <Ruler className="size-3 mr-1" /> Size Chart
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs px-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => del(p)} aria-label="Delete">
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!visible.length && <p className="mt-8 text-center text-muted-foreground">No products found matching filters.</p>}

      {/* Lifestyle Product Form Dialog */}
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[92vh] max-w-3xl flex flex-col p-0 overflow-hidden sm:rounded-xl bg-card border-border shadow-2xl">
          {/* Fixed Header with Brand Green Background and White Text */}
          <div className="bg-primary px-4 py-3 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-2 text-primary-foreground shrink-0 border-b border-primary/20">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <DialogTitle className="font-display text-lg sm:text-3xl uppercase tracking-wider text-white drop-shadow-xs truncate">
                {draft?.id ? "Edit Apparel Product" : "New Apparel Product"}
              </DialogTitle>
              {calculateDiscount() && (
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white uppercase backdrop-blur-xs shrink-0">
                  {calculateDiscount()}
                </span>
              )}
            </div>
            <p className="text-xs text-white/80 hidden sm:block">
              {draft?.id ? "Update details & photography" : "Add item to collection"}
            </p>
          </div>

          {draft && (
            <>
              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Product Title & Category */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <Label className="text-xs font-bold">Product Title</Label>
                  <Input
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="e.g. Classic Pique Polo · Deep Teal"
                    className="mt-1 bg-muted/40"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold">Category</Label>
                  <select
                    className="mt-1 w-full rounded-md border border-border bg-card p-2 text-sm h-9"
                    value={draft.category_id}
                    onChange={(e) => setDraft({ ...draft, category_id: e.target.value })}
                  >
                    <option value="">None (Unassigned)</option>
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Additional Categories (multi-category membership) */}
              <div className="space-y-2">
                <Label className="text-xs font-bold flex items-center gap-1.5">
                  <Tag className="size-3.5 text-primary" /> Additional Categories
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Toggle extra categories — this product will appear in all of them (primary excluded automatically).
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {cats
                    .filter((c) => c.id !== draft.category_id)
                    .map((c) => {
                      const active = draft.extra_category_ids.includes(c.id);
                      return (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => toggleExtraCategory(c.id)}
                          className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                            active
                              ? "bg-primary text-primary-foreground border-primary shadow-xs"
                              : "bg-card text-muted-foreground border-border hover:border-primary/50"
                          }`}
                        >
                          {c.name}
                          {active && <Check className="size-3 stroke-[3]" />}
                        </button>
                      );
                    })}
                  {cats.length === 0 && <span className="text-xs text-muted-foreground">No categories yet.</span>}
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-muted/20 p-3.5 rounded-xl border border-border">
                <div>
                  <Label className="text-xs font-bold">Regular Price (BDT)</Label>
                  <Input
                    type="number"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                    className="mt-1 bg-card text-sm"
                    placeholder="1200"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold">Sale Price BDT (Opt)</Label>
                  <Input
                    type="number"
                    placeholder="e.g. 950"
                    value={draft.sale_price}
                    onChange={(e) => setDraft({ ...draft, sale_price: e.target.value })}
                    className="mt-1 bg-card text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="stock" className="text-xs font-bold">Stock Available</Label>
                  <Input
                    id="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={draft.stock}
                    onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
                    className="mt-1 bg-card text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="low-stock" className="text-xs font-bold">Low Alert Limit</Label>
                  <Input
                    id="low-stock"
                    type="number"
                    min="0"
                    step="1"
                    value={draft.low_stock_threshold}
                    onChange={(e) => setDraft({ ...draft, low_stock_threshold: e.target.value })}
                    className="mt-1 bg-card text-sm"
                  />
                </div>
              </div>

              {/* Sizes with Lifestyle Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <Ruler className="size-3.5 text-primary" /> Size Curve (Click to toggle)
                  </Label>
                  <span className="text-[11px] text-muted-foreground">Standard apparel sizing</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {LIFESTYLE_SIZES.map((sz) => {
                    const active = csv(draft.sizes).includes(sz);
                    return (
                      <button
                        type="button"
                        key={sz}
                        onClick={() => toggleSize(sz)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-bold transition ${
                          active
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-card text-foreground border-border hover:border-primary/50"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                  <span className="text-muted-foreground self-center px-1 text-xs">|</span>
                  {NUMERIC_WAIST_SIZES.map((sz) => {
                    const active = csv(draft.sizes).includes(sz);
                    return (
                      <button
                        type="button"
                        key={sz}
                        onClick={() => toggleSize(sz)}
                        className={`rounded-md border px-2 py-1 text-xs font-semibold transition ${
                          active
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-card text-muted-foreground border-border hover:border-primary/50"
                        }`}
                      >
                        {sz}&quot;
                      </button>
                    );
                  })}
                </div>
                <Input
                  value={draft.sizes}
                  onChange={(e) => setDraft({ ...draft, sizes: e.target.value })}
                  placeholder="Comma separated sizes e.g. S,M,L,XL"
                  className="bg-muted/30 text-xs h-8"
                />
              </div>

              {/* Per-product Size Chart editor (shared with category admin) */}
              <SizeChartEditor
                value={draft.size_chart}
                onChange={(rows) => setDraft({ ...draft, size_chart: rows })}
                title="Per-Product Size Chart (inches)"
                hint="Leave empty to fall back to the category default on the product page."
                emptyHint="No custom chart — the product page will use the category default size guide."
                clearLabel="Clear (use category default)"
              />

              {/* Colors with Swatches */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <Palette className="size-3.5 text-primary" /> Color Palette &amp; Shades
                  </Label>
                  <span className="text-[11px] text-muted-foreground">Click swatch to toggle color</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {LIFESTYLE_COLORS.map((col) => {
                    const active = csv(draft.colors).includes(col.name);
                    return (
                      <button
                        type="button"
                        key={col.name}
                        onClick={() => toggleColor(col.name)}
                        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? "bg-secondary text-secondary-foreground border-primary ring-2 ring-primary/20 shadow-xs"
                            : "bg-card text-foreground border-border hover:border-primary/40"
                        }`}
                      >
                        <span
                          className="size-3 rounded-full border border-black/20"
                          style={{ backgroundColor: col.hex }}
                        />
                        <span>{col.name}</span>
                        {active && <Check className="size-3 text-primary stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
                <Input
                  value={draft.colors}
                  onChange={(e) => setDraft({ ...draft, colors: e.target.value })}
                  placeholder="Comma separated colors e.g. Deep Teal, Slate Grey"
                  className="bg-muted/30 text-xs h-8"
                />
              </div>

              {/* Description & Fabric Snippets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <Layers className="size-3.5 text-primary" /> Product Details &amp; Fabric Composition
                  </Label>
                  <span className="text-[11px] text-muted-foreground">Quick apparel snippets:</span>
                </div>

                <div className="flex flex-wrap gap-1.5 pb-1">
                  {FABRIC_SNIPPETS.map((snip, sIdx) => (
                    <button
                      type="button"
                      key={sIdx}
                      onClick={() => {
                        const current = draft.description ? `${draft.description}\n\n${snip}` : snip;
                        setDraft({ ...draft, description: current });
                      }}
                      className="rounded border border-border bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground transition"
                    >
                      + {snip.split(",")[0]}
                    </button>
                  ))}
                </div>

                <Textarea
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  rows={4}
                  placeholder="Premium 100% Combed Cotton, 220 GSM heavyweight knit, bio-washed and pre-shrunk..."
                  className="bg-muted/30 text-xs leading-relaxed"
                />
              </div>

              {/* 100% Drag & Drop Studio Photos */}
              <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-bold text-sm text-foreground">
                      Product Photography ({draft.images.length} images)
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      First image is the main store front cover. Use arrows to re-order.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs uppercase font-semibold"
                    onClick={() => setGalleryOpen(true)}
                  >
                    <ImageIcon className="mr-1.5 size-3.5" /> Media Gallery
                  </Button>
                </div>

                {/* Thumbnails with Reordering & Studio Edit */}
                {draft.images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 pt-1">
                    {draft.images.map((src, idx) => {
                      const isCover = idx === 0;
                      return (
                        <div
                          key={idx}
                          className={`group relative aspect-[3/4] rounded-lg border overflow-hidden bg-card shadow-xs transition ${
                            isCover ? "ring-2 ring-primary border-primary" : "border-border"
                          }`}
                        >
                          <img src={src} alt="" className="size-full object-cover" />

                          {isCover && (
                            <span className="absolute top-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground uppercase shadow-xs">
                              Cover
                            </span>
                          )}

                          {/* Hover Controls */}
                          <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5 text-white">
                            <div className="flex justify-between items-center">
                              {!isCover ? (
                                <button
                                  type="button"
                                  onClick={() => setAsCover(idx)}
                                  className="rounded bg-primary/90 hover:bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground flex items-center gap-0.5"
                                  title="Make this primary cover photo"
                                >
                                  <Star className="size-2.5" /> Cover
                                </button>
                              ) : <span />}
                              <button
                                type="button"
                                onClick={() => setDraft({
                                  ...draft,
                                  images: draft.images.filter((_, i) => i !== idx),
                                })}
                                className="rounded bg-destructive p-1 text-destructive-foreground hover:opacity-90"
                                title="Remove photo"
                              >
                                <X className="size-2.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/20">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => movePhoto(idx, idx - 1)}
                                className="rounded bg-white/20 hover:bg-white/30 p-1 disabled:opacity-20"
                                title="Move Left"
                              >
                                <ArrowLeft className="size-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPhotoIndex(idx)}
                                className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground flex items-center gap-0.5"
                              >
                                <Sparkles className="size-2.5" /> Studio
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.images.length - 1}
                                onClick={() => movePhoto(idx, idx + 1)}
                                className="rounded bg-white/20 hover:bg-white/30 p-1 disabled:opacity-20"
                                title="Move Right"
                              >
                                <ArrowRight className="size-2.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 100% Drag & Drop Upload Zone */}
                <DragDropUpload
                  onFilesSelected={handleUploadFiles}
                  isUploading={busy}
                  multiple={true}
                  compact={true}
                  label="Drag & drop new clothing photos here"
                  sublabel="100% Drag & Drop active • Supports bulk high-res image drops"
                />
              </div>

              {/* Switches */}
              <div className="flex flex-wrap gap-6 border-t border-border pt-3">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <Switch
                    checked={draft.featured}
                    onCheckedChange={(v) => setDraft({ ...draft, featured: v })}
                  />{" "}
                  Featured in Best Sellers &amp; Lookbooks
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <Switch checked={draft.active} onCheckedChange={(v) => setDraft({ ...draft, active: v })} />{" "}
                  Visible on Storefront
                </label>
              </div>
            </div>

            {/* Fixed Sticky Footer with Save Button */}
            <div className="bg-muted/40 px-4 sm:px-6 py-3.5 border-t border-border flex items-center justify-between shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraft(null)}
                className="text-xs uppercase"
              >
                Cancel
              </Button>
              <Button
                className="uppercase tracking-wider font-bold text-xs h-9 px-6 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                onClick={save}
                disabled={busy}
              >
                {busy ? "Saving Product…" : "Save Product Details"}
              </Button>
            </div>
          </>
        )}
        </DialogContent>
      </Dialog>

      {/* Quick Size Chart Editor (from product card) */}
      <Dialog open={!!chartTarget} onOpenChange={(o) => !o && setChartTarget(null)}>
        <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto sm:rounded-xl bg-card border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl uppercase tracking-wider pr-6">
              Size Chart — {chartTarget?.name}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground -mt-2">
            Measurements in inches. This product&rsquo;s chart always wins; leave it empty to use
            the category default.
          </p>
          <SizeChartEditor
            value={chartRows}
            onChange={setChartRows}
            title="Per-Product Size Chart (inches)"
            hint="Leave empty to fall back to the category default size guide."
            emptyHint="No custom chart — the product page will use the category default size guide."
            clearLabel="Clear (use category default)"
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setChartTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={saveQuickChart}
              disabled={savingChart}
              className="uppercase tracking-wider font-semibold text-xs"
            >
              {savingChart ? "Saving…" : "Save Size Chart"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Media Gallery Selector */}
      <MediaGalleryModal
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        onSelect={(selected) => {
          if (draft) {
            setDraft({
              ...draft,
              images: Array.from(new Set([...draft.images, ...selected])),
            });
          }
        }}
        allowMultiple={true}
      />

      {/* Embedded Photo Editor for existing draft images */}
      <PhotoEditorModal
        open={editingPhotoIndex !== null}
        onOpenChange={(op) => !op && setEditingPhotoIndex(null)}
        imageUrl={editingPhotoIndex !== null && draft ? draft.images[editingPhotoIndex] || null : null}
        onSave={(newUrl) => {
          if (draft && editingPhotoIndex !== null) {
            const nextImages = [...draft.images];
            nextImages[editingPhotoIndex] = newUrl;
            setDraft({ ...draft, images: nextImages });
          }
        }}
      />
    </div>
  );
}
