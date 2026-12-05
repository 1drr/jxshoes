"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UploadCloud,
  Cloud,
  Sparkles,
  Copy,
  Search,
  Image as ImageIcon,
  Trash2,
  Maximize2,
  LayoutGrid,
  List as ListIcon,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  Package,
  FolderTree,
  Library,
  ExternalLink,
  Calendar,
  FileImage,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { uploadProductImage } from "@/lib/admin";
import { PhotoEditorModal } from "@/components/admin/PhotoEditorModal";
import { DragDropUpload } from "@/components/admin/DragDropUpload";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface StorageAsset {
  name: string;
  size: number;
  type: string;
  createdAt: string;
  /** 24h signed URL for previews inside this session. */
  previewUrl: string;
  /** Cloudinary assets: permanent CDN URL (never expires). */
  directUrl?: string;
}

type UploadItem = {
  id: string;
  file: File;
  status: "uploading" | "done" | "error";
  url?: string;
  error?: string;
};

type FilterType = "all" | "linked" | "unlinked" | "stock";
type ViewMode = "grid" | "list";
type SortKey = "newest" | "oldest" | "name" | "size";

const STOCK_LIBRARY = [
  "/images/hero.jpg",
  "/images/cat-men.jpg",
  "/images/cat-women.jpg",
  "/images/cat-unisex.jpg",
  "/images/p-tee-teal.jpg",
  "/images/p-polo-navy.jpg",
  "/images/p-henley-mint.jpg",
  "/images/p-henley-grey.jpg",
  "/images/p-women-white.jpg",
];

const NO_ASSETS: StorageAsset[] = [];
const NO_USAGE = new Map<string, number>();
const BUCKET = "product-images";
/** Matches a storage object inside any stored signed-URL string. */
const pathInUrl = (name: string) => `${BUCKET}/${encodeURIComponent(name)}`;
const formatBytes = (b: number) =>
  b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

/**
 * Sample library rendered while previewing the admin panel without a signed-in
 * admin session (local demo mode). Never returned for a real session.
 */
function produceDemoLibrary(): { assets: StorageAsset[]; usage: Map<string, number>; demo: true } {
  const seed: Array<[string, string, number, number, string]> = [
    // name, backing stock image, size (bytes), # of catalog references, created date
    ["oversized-tee-charcoal-01.jpg", STOCK_LIBRARY[4], 862_144, 2, "2026-10-18T09:24:10Z"],
    ["oversized-tee-charcoal-02.jpg", STOCK_LIBRARY[4], 925_696, 1, "2026-10-18T09:26:41Z"],
    ["henley-mint-fold-04.jpg", STOCK_LIBRARY[6], 1_128_512, 1, "2026-10-15T14:03:02Z"],
    ["polo-navy-back-detail.jpg", STOCK_LIBRARY[5], 1_009_664, 1, "2026-10-14T11:47:55Z"],
    ["women-mockup-white-01.jpg", STOCK_LIBRARY[8], 884_736, 1, "2026-10-12T16:12:29Z"],
    ["hero-banner-autumn-drop.jpg", STOCK_LIBRARY[0], 1_577_984, 0, "2026-10-10T08:30:00Z"],
    ["banner-cat-men.jpg", STOCK_LIBRARY[1], 1_351_680, 1, "2026-10-06T19:40:12Z"],
    ["banner-cat-women.jpg", STOCK_LIBRARY[2], 1_570_816, 1, "2026-10-06T19:42:03Z"],
    ["banner-cat-unisex.jpg", STOCK_LIBRARY[3], 1_209_344, 1, "2026-10-06T19:44:26Z"],
    ["campaign-lookbook-mint.jpg", STOCK_LIBRARY[6], 1_048_576, 0, "2026-09-28T10:05:47Z"],
    ["placeholder-grey-v2.jpg", STOCK_LIBRARY[7], 664_832, 0, "2026-09-21T07:15:33Z"],
  ];
  const usage = new Map<string, number>();
  seed.forEach(([name, , , refs]) => usage.set(name, refs));
  return {
    assets: seed.map(([name, previewUrl, size, , createdAt]) => ({
      name,
      size,
      type: "image/jpeg",
      createdAt,
      previewUrl,
    })),
    usage,
    demo: true,
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AdminMediaPage() {
  const qc = useQueryClient();

  const [q, setQ] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);
  const [detail, setDetail] = useState<{ asset: StorageAsset; stock?: boolean } | null>(null);
  const [editUrl, setEditUrl] = useState<string | null>(null);
  const [fullscreenUrl, setFullscreenUrl] = useState<string | null>(null);

  /* Global page-level drop overlay ------------------------------------ */
  const [pageDragOver, setPageDragOver] = useState(false);

  /* Cloud source browser ------------------------------------------------ */
  const [provider, setProvider] = useState<"supabase" | "cloudinary">("cloudinary");

  const authHeaders = async (): Promise<Record<string, string>> => {
    const { data: s } = await supabase.auth.getSession();
    const token = s.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };
  useEffect(() => {
    let depth = 0;
    const onEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      depth += 1;
      setPageDragOver(true);
    };
    const onLeave = () => {
      depth -= 1;
      if (depth <= 0) {
        depth = 0;
        setPageDragOver(false);
      }
    };
    const onOver = (e: DragEvent) => e.preventDefault();
    const onDrop = () => {
      depth = 0;
      setPageDragOver(false);
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("dragover", onOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  /* Upload queue ------------------------------------------------------- */
  const [queue, setQueue] = useState<UploadItem[]>([]);

  const enqueue = (files: File[]) => {
    const isDemo = !!data?.demo;
    if (isDemo) {
      toast.info("Demo preview — real uploads happen after you sign in with the admin account.");
      return;
    }
    const items: UploadItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
      file,
      status: "uploading",
    }));
    setQueue((prev) => [...prev, ...items]);
    (async () => {
      for (const item of items) {
        try {
          // Every upload lands in Cloudinary, organized under jxshoes/media.
          const url = await uploadProductImage(item.file, "media");
          setQueue((prev) =>
            prev.map((u) => (u.id === item.id ? { ...u, status: "done", url } : u))
          );
        } catch (e) {
          setQueue((prev) =>
            prev.map((u) =>
              u.id === item.id
                ? { ...u, status: "error", error: (e as Error).message || "Upload failed" }
                : u
            )
          );
        }
      }
      qc.invalidateQueries({ queryKey: ["admin-media-library"] });
    })();
  };

  const clearFinished = () => setQueue((prev) => prev.filter((u) => u.status === "uploading"));

  /* Library data ------------------------------------------------------- */
  const { data, isLoading } = useQuery({
    queryKey: ["admin-media-library", provider],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        // Demo preview mode (no signed-in admin yet).
        return produceDemoLibrary();
      }
      if (provider === "cloudinary") {
        const res = await fetch("/api/admin/media", { headers: await authHeaders() });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || `Cloudinary request failed (${res.status})`);
        return {
          assets: (json.assets ?? []) as StorageAsset[],
          usage: new Map<string, number>(Object.entries(json.usage ?? {})),
          demo: false,
        } as const;
      }
      const [storageRes, prodsRes, catsRes] = await Promise.all([
        supabase.storage.from(BUCKET).list("", {
          limit: 2000,
          sortBy: { column: "created_at", order: "desc" },
        }),
        supabase.from("products").select("images"),
        supabase.from("categories").select("image_url"),
      ]);
      if (storageRes.error) throw storageRes.error;

      const entries = (storageRes.data ?? []).filter((f) => f.name && f.metadata);
      if (entries.length > 0) {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrls(entries.map((f) => f.name), 60 * 60 * 24);
        const urlMap = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

        const assets: StorageAsset[] = entries.map((f) => ({
          name: f.name,
          size: f.metadata?.size ?? 0,
          type: f.metadata?.mimetype ?? "image",
          createdAt: f.created_at ?? "",
          previewUrl: urlMap.get(f.name) ?? "",
        }));

        // DB usage: does any product/category reference this object path?
        const usedUrls = new Set<string>();
        prodsRes.data?.forEach((p) => p.images?.forEach((u: string) => u && usedUrls.add(u)));
        catsRes.data?.forEach((c) => c.image_url && usedUrls.add(c.image_url));
        const usage = new Map<string, number>();
        assets.forEach((a) => {
          let count = 0;
          usedUrls.forEach((u) => {
            if (u.includes(pathInUrl(a.name))) count += 1;
          });
          usage.set(a.name, count);
        });

        return { assets, usage, demo: false };
      }
      return { assets: [] as StorageAsset[], usage: new Map<string, number>(), demo: false };
    },
  });

  const assets = data?.assets ?? NO_ASSETS;
  const usage = data?.usage ?? NO_USAGE;

  const stockAssets = useMemo(
    () =>
      STOCK_LIBRARY.map((path) => ({
        name: path,
        size: 0,
        type: "stock",
        createdAt: "",
        previewUrl: path,
      })),
    []
  );

  const isLinked = (name: string) => (usage.get(name) ?? 0) > 0;

  /* Filtering / sorting ------------------------------------------------ */
  const visibleAssets = useMemo(() => {
    let list = assets;
    const linked = (name: string) => (usage.get(name) ?? 0) > 0;
    if (filterType === "linked") list = list.filter((a) => linked(a.name));
    if (filterType === "unlinked") list = list.filter((a) => !linked(a.name));
    if (q.trim()) {
      const needle = q.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(needle));
    }
    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortKey === "newest") return b.createdAt.localeCompare(a.createdAt);
      if (sortKey === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (sortKey === "name") return a.name.localeCompare(b.name);
      return b.size - a.size;
    });
    return sorted;
  }, [assets, filterType, q, sortKey, usage]);

  const visibleStock = useMemo(
    () =>
      filterType === "all" || filterType === "stock"
        ? stockAssets.filter((s) => !q.trim() || s.name.toLowerCase().includes(q.toLowerCase()))
        : [],
    [filterType, q, stockAssets]
  );

  const totalStorage = assets.reduce((sum, a) => sum + a.size, 0);
  const linkedCount = assets.filter((a) => isLinked(a.name)).length;
  const unlinkedCount = assets.length - linkedCount;

  /* Selection ---------------------------------------------------------- */
  const toggleSelect = (name: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const startSelectMode = (name: string) => {
    setSelectMode(true);
    setSelected(new Set([name]));
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelected(new Set());
  };

  const deleteAssets = async (names: string[]) => {
    if (data?.demo) {
      toast.info("Demo preview — deletion is disabled until you sign in to the real admin.");
      setConfirmDelete(null);
      exitSelectMode();
      return;
    }
    try {
      if (provider === "cloudinary") {
        const res = await fetch("/api/admin/media", {
          method: "DELETE",
          headers: { "Content-Type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ ids: names }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || `Cloudinary delete failed (${res.status})`);
        toast.success(`Deleted ${names.length} media file(s) from Cloudinary.`);
        exitSelectMode();
        qc.invalidateQueries({ queryKey: ["admin-media-library"] });
        return;
      }
      const { error } = await supabase.storage.from(BUCKET).remove(names);
      if (error) throw error;
      toast.success(`Deleted ${names.length} media file(s) from storage.`);
      exitSelectMode();
      qc.invalidateQueries({ queryKey: ["admin-media-library"] });
    } catch (e) {
      toast.error((e as Error).message || "Failed to delete media.");
    }
  };

  const copyUrl = async (url: string, name?: string) => {
    try {
      // Refresh a 10-year link so the copied URL stays valid like product images.
      if (name) {
        const { data } = await supabase.storage.from(BUCKET).createSignedUrl(name, 60 * 60 * 24 * 365 * 10);
        if (data?.signedUrl) url = data.signedUrl;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Media URL copied to clipboard!");
    } catch {
      toast.error("Could not copy URL.");
    }
  };

  /* Detail dialog metadata helpers ------------------------------------- */
  const linksFor = (name: string) => {
    const count = usage.get(name) ?? 0;
    return count;
  };

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <span className="font-display text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
            JxShoes Studio
          </span>
          <h1 className="text-4xl font-bold uppercase mt-1">Media Library</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Centralized digital asset manager for apparel photography, category banners, and campaign visuals.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center rounded-md border border-input overflow-hidden h-9"
            role="tablist"
            aria-label="Media source"
          >
            <button
              role="tab"
              aria-selected={provider === "supabase"}
              onClick={() => setProvider("supabase")}
              className={`flex items-center gap-1.5 px-3 text-xs font-semibold uppercase tracking-wider transition ${
                provider === "supabase"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <HardDrive className="size-3" /> Supabase
            </button>
            <button
              role="tab"
              aria-selected={provider === "cloudinary"}
              onClick={() => setProvider("cloudinary")}
              className={`flex items-center gap-1.5 px-3 text-xs font-semibold uppercase tracking-wider transition ${
                provider === "cloudinary"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Cloud className="size-3" /> Cloudinary
            </button>
          </div>
          <Button
            variant={selectMode ? "secondary" : "outline"}
            size="sm"
            className="h-9 text-xs uppercase tracking-wider font-semibold"
            onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
          >
            {selectMode ? "Cancel Selection" : "Select Assets"}
          </Button>
        </div>
      </div>

      {/* Demo preview banner */}
      {data?.demo && (
        <div className="flex items-center gap-2.5 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
          <Sparkles className="size-4 shrink-0 text-primary" />
          <p className="text-xs leading-relaxed">
            <strong className="font-bold uppercase tracking-wider">Demo Preview</strong> — sample assets are shown so
            you can try the layout. Sign in with the admin account to manage your real cloud media.
          </p>
        </div>
      )}

      {/* Upload zone */}
      <DragDropUpload
        onFilesSelected={enqueue}
        isUploading={queue.some((u) => u.status === "uploading")}
        multiple={true}
        label="Drag & drop high-resolution apparel photos here to bulk upload"
        sublabel="Stored instantly in the Cloudinary CDN (jxshoes/media) • JPG, PNG, WebP up to 10MB"
        className="bg-card shadow-xs"
      />

      {/* Upload queue */}
      {queue.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <UploadCloud className="size-3.5 text-primary" />
              Upload Queue ({queue.filter((u) => u.status === "uploading").length} active)
            </p>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 text-[11px] uppercase font-semibold"
              onClick={clearFinished}
              disabled={queue.some((u) => u.status === "uploading")}
            >
              Clear Finished
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-md border border-border bg-muted/40 px-3 py-2"
              >
                {item.status === "uploading" ? (
                  <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
                ) : item.status === "done" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-chart-2" />
                ) : (
                  <AlertTriangle className="size-4 shrink-0 text-destructive" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{item.file.name}</p>
                  {item.status === "uploading" ? (
                    <p className="text-[11px] text-primary font-semibold mt-0.5 flex items-center gap-1">
                      <Loader2 className="size-2.5 animate-spin" /> Uploading…
                    </p>
                  ) : item.status === "error" ? (
                    <p className="text-[11px] text-destructive truncate">{item.error}</p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Uploaded successfully</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <FileImage className="size-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Assets</span>
          </div>
          <p className="text-2xl font-bold mt-1">{assets.length}</p>
          <p className="text-[11px] text-muted-foreground">{assets.length + stockAssets.length} with stock library</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Package className="size-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Linked In Catalog</span>
          </div>
          <p className="text-2xl font-bold mt-1">{linkedCount}</p>
          <p className="text-[11px] text-muted-foreground">Used by products or categories</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <AlertTriangle className="size-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Unlinked</span>
          </div>
          <p className="text-2xl font-bold mt-1">{unlinkedCount}</p>
          <p className="text-[11px] text-muted-foreground">Safe to clean up</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <HardDrive className="size-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Storage Used</span>
          </div>
          <p className="text-2xl font-bold mt-1">{formatBytes(totalStorage)}</p>
          <p className="text-[11px] text-muted-foreground">
            {provider === "cloudinary" ? "Cloudinary CDN" : "Supabase storage (legacy)"}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-y border-border py-3 bg-card px-4 rounded-lg">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilterType("all")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filterType === "all"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            All ({assets.length + visibleStock.length})
          </button>
          <button
            onClick={() => setFilterType("linked")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filterType === "linked"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            In Use ({linkedCount})
          </button>
          <button
            onClick={() => setFilterType("unlinked")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filterType === "unlinked"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Unlinked ({unlinkedCount})
          </button>
          <button
            onClick={() => setFilterType("stock")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filterType === "stock"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Stock Library ({stockAssets.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Sort */}
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="h-8 rounded-md border border-input bg-muted/50 px-2 text-xs font-semibold text-foreground outline-none focus:ring-1 focus:ring-ring"
            aria-label="Sort media"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name A–Z</option>
            <option value="size">Largest First</option>
          </select>

          {/* View toggle */}
          <div className="flex items-center rounded-md border border-input overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 transition ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
              title="Grid view"
            >
              <LayoutGrid className="size-3.5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 transition ${viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
              title="List view"
            >
              <ListIcon className="size-3.5" />
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Search filename or path..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="bg-muted/50 pl-8 text-xs h-8"
            />
          </div>
        </div>
      </div>

      {/* Selection action bar */}
      {selectMode && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5">
          <p className="text-xs font-semibold">
            {selected.size} asset{selected.size === 1 ? "" : "s"} selected
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() =>
                setSelected(new Set(visibleAssets.filter((a) => !isLinked(a.name)).map((a) => a.name)))
              }
              disabled={unlinkedCount === 0}
            >
              Select All Unlinked
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="h-7 text-xs uppercase tracking-wider"
              disabled={selected.size === 0}
              onClick={() => setConfirmDelete(Array.from(selected))}
            >
              <Trash2 className="size-3 mr-1" /> Delete Selected
            </Button>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-lg border border-border bg-muted/50 animate-pulse" />
          ))}
        </div>
      )}

      {/* Cloud assets grid */}
      {!isLoading && visibleAssets.length > 0 && (
        <>
          {filterType !== "stock" && (
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {filterType === "unlinked" ? "Unlinked Cloud Uploads" : "Cloud Uploads"}
            </p>
          )}
          {viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {visibleAssets.map((asset) => (
                <MediaCard
                  key={asset.name}
                  asset={asset}
                  linked={isLinked(asset.name)}
                  selectMode={selectMode}
                  selected={selected.has(asset.name)}
                  onToggle={() => toggleSelect(asset.name)}
                  onOpenDetail={() => setDetail({ asset })}
                  onStartSelect={() => startSelectMode(asset.name)}
                />
              ))}
            </div>
          ) : (
            <MediaList
              assets={visibleAssets}
              usage={usage}
              selectMode={selectMode}
              selected={selected}
              onToggle={toggleSelect}
              onOpenDetail={(asset) => setDetail({ asset })}
              onCopy={(a) => copyUrl(a.directUrl ?? a.previewUrl, a.directUrl ? undefined : a.name)}
            />
          )}
        </>
      )}

      {/* Stock library grid */}
      {visibleStock.length > 0 && (
        <>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Stock Library — bundled storefront assets
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {visibleStock.map((asset) => (
              <div
                key={asset.name}
                onClick={() => setDetail({ asset, stock: true })}
                className="group relative aspect-[3/4] rounded-lg border border-border bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-primary/50 transition cursor-pointer"
              >
                <img
                  src={asset.previewUrl}
                  alt={asset.name}
                  className="size-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <Badge className="absolute top-2 left-2 text-[9px] uppercase font-bold tracking-wider bg-background/80 text-foreground border border-border">
                  <Library className="size-2.5 mr-1" /> Stock
                </Badge>
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end gap-1.5">
                  <p className="text-[10px] font-mono text-white/90 truncate">{asset.name}</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full text-xs h-7 uppercase tracking-wider"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetail({ asset, stock: true });
                    }}
                  >
                    <Maximize2 className="size-3 mr-1" /> View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Empty state */}
      {!isLoading && visibleAssets.length === 0 && visibleStock.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
          <ImageIcon className="mx-auto size-10 text-muted-foreground/50 mb-3" />
          <p className="text-sm font-semibold">No media items found</p>
          <p className="text-xs text-muted-foreground mt-1">
            Try another search term or drag photos into the drop zone above.
          </p>
        </div>
      )}

      {/* Global page drag overlay */}
      {pageDragOver && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-primary/10 backdrop-blur-sm flex items-center justify-center">
          <div className="rounded-xl border-2 border-dashed border-primary bg-card/95 px-8 py-6 shadow-lg text-center">
            <UploadCloud className="mx-auto size-10 text-primary animate-bounce" strokeWidth={1.5} />
            <p className="text-sm font-bold uppercase tracking-wider mt-2">Drop Photos Anywhere</p>
            <p className="text-xs text-muted-foreground mt-0.5">Release to upload directly to the Media Library</p>
          </div>
        </div>
      )}

      {/* Bulk delete confirmation */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(op) => !op && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wider">
              Delete {confirmDelete?.length} media file(s)?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.some((n) => isLinked(n)) ? (
                <span className="font-semibold text-destructive">
                  Warning: some selected files are still used by products or categories. Deleting them will break
                  those images across the storefront.
                </span>
              ) : (
                "These files will be permanently removed from cloud storage. This cannot be undone."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Files</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (confirmDelete) deleteAssets(confirmDelete);
                setConfirmDelete(null);
              }}
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Asset detail dialog */}
      <Dialog open={!!detail} onOpenChange={(op) => !op && setDetail(null)}>
        <DialogContent className="max-w-2xl p-4 bg-card sm:rounded-xl">
          <DialogHeader className="border-b pb-2">
            <DialogTitle className="font-display text-xl uppercase tracking-wider">Asset Details</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 pt-2">
              <div className="relative aspect-[3/4] max-h-[55vh] w-full rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                {detail.asset.previewUrl ? (
                  <img
                    src={detail.asset.previewUrl}
                    alt={detail.asset.name}
                    className="max-h-full max-w-full object-contain cursor-zoom-in"
                    onClick={() => setFullscreenUrl(detail.asset.previewUrl)}
                  />
                ) : (
                  <ImageIcon className="size-10 text-muted-foreground/50" />
                )}
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-md border border-border bg-muted/40 px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Size</p>
                  <p className="font-semibold mt-0.5">
                    {detail.asset.size > 0 ? formatBytes(detail.asset.size) : "Bundled"}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/40 px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Type</p>
                  <p className="font-semibold mt-0.5 truncate">
                    {detail.asset.type === "stock" ? detail.asset.name.split(".").pop()?.toUpperCase() : detail.asset.type.replace("image/", "").toUpperCase()}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/40 px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Uploaded</p>
                  <p className="font-semibold mt-0.5 flex items-center gap-1">
                    <Calendar className="size-3 text-muted-foreground" />
                    {detail.asset.createdAt
                      ? new Date(detail.asset.createdAt).toLocaleDateString(undefined, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Bundled"}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/40 px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Usage</p>
                  <p className={`font-semibold mt-0.5 flex items-center gap-1 ${!detail.stock && linksFor(detail.asset.name) === 0 ? "text-chart-4" : ""}`}>
                    <FolderTree className="size-3 text-muted-foreground" />
                    {detail.stock
                      ? "Storefront"
                      : linksFor(detail.asset.name) > 0
                      ? `${linksFor(detail.asset.name)} reference(s)`
                      : "Unlinked"}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t pt-2 text-xs">
                <div className="truncate text-muted-foreground font-mono text-[11px] max-w-[65%]">
                  {detail.asset.name}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!detail.stock && (
                    <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => {
                      setConfirmDelete([detail.asset.name]);
                      setDetail(null);
                    }}>
                      <Trash2 className="size-3 mr-1" /> Delete
                    </Button>
                  )}
                  {!detail.stock && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() =>
                        copyUrl(detail.asset.directUrl ?? detail.asset.previewUrl, detail.asset.directUrl ? undefined : detail.asset.name)
                      }
                    >
                      <Copy className="size-3 mr-1" /> {detail.asset.directUrl ? "Copy CDN Link" : "Copy 10-Yr Link"}
                    </Button>
                  )}
                  {!detail.stock && (
                    <Button
                      size="sm"
                      className="h-7 text-xs uppercase"
                      onClick={() => {
                        const url = detail.asset.previewUrl;
                        setDetail(null);
                        setEditUrl(url);
                      }}
                    >
                      <Sparkles className="size-3 mr-1" /> Edit Photo
                    </Button>
                  )}
                  {detail.stock && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => copyUrl(detail.asset.previewUrl)}>
                      <Copy className="size-3 mr-1" /> Copy Path
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Fullscreen preview */}
      <Dialog open={!!fullscreenUrl} onOpenChange={(op) => !op && setFullscreenUrl(null)}>
        <DialogContent className="max-w-4xl p-2 bg-card sm:rounded-xl">
          {fullscreenUrl && (
            <img src={fullscreenUrl} alt="Fullscreen preview" className="max-h-[80vh] w-full object-contain rounded-lg" />
          )}
          <Button
            size="sm"
            variant="outline"
            className="absolute top-4 right-4 h-7 text-xs"
            onClick={() => fullscreenUrl && window.open(fullscreenUrl, "_blank")}
          >
            <ExternalLink className="size-3 mr-1" /> Open Original
          </Button>
        </DialogContent>
      </Dialog>

      {/* Embedded Photo Editor */}
      <PhotoEditorModal
        open={!!editUrl}
        onOpenChange={(op) => !op && setEditUrl(null)}
        imageUrl={editUrl}
        onSave={() => {
          qc.invalidateQueries({ queryKey: ["admin-media-library"] });
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Grid card                                                           */
/* ------------------------------------------------------------------ */

function MediaCard({
  asset,
  linked,
  selectMode,
  selected,
  onToggle,
  onOpenDetail,
  onStartSelect,
}: {
  asset: StorageAsset;
  linked: boolean;
  selectMode: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpenDetail: () => void;
  onStartSelect: () => void;
}) {
  return (
    <div
      onClick={() => (selectMode ? onToggle() : onOpenDetail())}
      className={`group relative aspect-[3/4] rounded-lg border overflow-hidden shadow-xs transition cursor-pointer ${
        selected
          ? "border-primary ring-2 ring-primary/40"
          : "border-border hover:shadow-md hover:border-primary/50"
      } bg-card`}
    >
      {asset.previewUrl ? (
        <img
          src={asset.previewUrl}
          alt={asset.name}
          className="size-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-muted">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Selection checkbox */}
      <div
        className={`absolute top-2 left-2 transition-opacity ${selectMode || selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox checked={selected} onCheckedChange={() => onToggle()} className="bg-background/80" />
      </div>

      {/* Status badges */}
      <div className="absolute top-2 right-2 flex gap-1">
        {!linked && (
          <Badge className="text-[9px] uppercase font-bold tracking-wider bg-chart-4/90 text-foreground border-0">
            Unlinked
          </Badge>
        )}
      </div>

      {/* Hover overlay */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-between text-white pointer-events-none">
        <div />
          {!selectMode && (
            <>
              <p className="text-[10px] font-mono text-white/90 truncate">{asset.name}</p>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  className="flex-1 text-xs h-7 uppercase tracking-wider bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetail();
                  }}
                >
                  <Sparkles className="size-3 mr-1" /> Manage
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="text-xs h-7 uppercase tracking-wider px-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartSelect();
                  }}
                >
                  Select
                </Button>
              </div>
            </>
          )}
        </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* List view                                                           */
/* ------------------------------------------------------------------ */

function MediaList({
  assets,
  usage,
  selectMode,
  selected,
  onToggle,
  onOpenDetail,
  onCopy,
}: {
  assets: StorageAsset[];
  usage: Map<string, number>;
  selectMode: boolean;
  selected: Set<string>;
  onToggle: (name: string) => void;
  onOpenDetail: (asset: StorageAsset) => void;
  onCopy: (asset: StorageAsset) => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/60 text-left">
              {selectMode && <th className="w-10 px-3 py-2" />}
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px] w-14">Thumb</th>
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px]">File</th>
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px]">Size</th>
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px]">Type</th>
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px]">Uploaded</th>
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px]">Usage</th>
              <th className="px-3 py-2 font-bold uppercase tracking-wider text-[10px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => {
              const links = usage.get(asset.name) ?? 0;
              return (
                <tr
                  key={asset.name}
                  onClick={() => (selectMode ? onToggle(asset.name) : onOpenDetail(asset))}
                  className={`border-b border-border/60 last:border-0 cursor-pointer transition hover:bg-muted/40 ${selected.has(asset.name) ? "bg-primary/5" : ""}`}
                >
                  {selectMode && (
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selected.has(asset.name)}
                        onCheckedChange={() => onToggle(asset.name)}
                      />
                    </td>
                  )}
                  <td className="px-3 py-2">
                    <div className="size-10 rounded-md overflow-hidden border border-border bg-muted">
                      {asset.previewUrl && (
                        <img src={asset.previewUrl} alt={asset.name} className="size-full object-cover" loading="lazy" />
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 max-w-[220px]">
                    <p className="truncate font-semibold">{asset.name}</p>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">{formatBytes(asset.size)}</td>
                  <td className="px-3 py-2 text-muted-foreground uppercase whitespace-nowrap">
                    {asset.type.replace("image/", "")}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                    {asset.createdAt
                      ? new Date(asset.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
                      : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {links > 0 ? (
                      <Badge variant="secondary" className="text-[10px]">
                        {links} reference(s)
                      </Badge>
                    ) : (
                      <Badge className="text-[10px] bg-chart-4/20 text-foreground border-0">Unlinked</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => onCopy(asset)} title="Copy 10-year URL">
                      <Copy className="size-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 hover:bg-primary/10"
                      onClick={() => onOpenDetail(asset)}
                      title="Manage asset"
                    >
                      <Sparkles className="size-3 text-primary" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
