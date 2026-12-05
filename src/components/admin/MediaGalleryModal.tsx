"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Check, 
  Copy, 
  Sparkles, 
  Search, 
  Image as ImageIcon,
  CheckCircle2,
  FolderOpen
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { uploadProductImage } from "@/lib/admin";
import { PhotoEditorModal } from "@/components/admin/PhotoEditorModal";
import { DragDropUpload } from "@/components/admin/DragDropUpload";
import { toast } from "sonner";

interface MediaGalleryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect?: (urls: string[]) => void;
  allowMultiple?: boolean;
}

export function MediaGalleryModal({
  open,
  onOpenChange,
  onSelect,
  allowMultiple = true,
}: MediaGalleryModalProps) {
  const [q, setQ] = useState("");
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [editUrl, setEditUrl] = useState<string | null>(null);

  // Query existing product and category images from database
  const { data: dbImages = [], refetch } = useQuery({
    queryKey: ["admin-media-images"],
    queryFn: async () => {
      const { data: prods } = await supabase.from("products").select("images");
      const { data: cats } = await supabase.from("categories").select("image_url");

      const allUrls = new Set<string>();
      prods?.forEach((p) => {
        p.images?.forEach((url: string) => url && allUrls.add(url));
      });
      cats?.forEach((c) => {
        if (c.image_url) allUrls.add(c.image_url);
      });

      // Default stock image assets in public/images
      const localStock = [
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
      localStock.forEach((url) => allUrls.add(url));

      return Array.from(allUrls);
    },
    enabled: open,
  });

  const filtered = dbImages.filter((url) =>
    url.toLowerCase().includes(q.toLowerCase())
  );

  const toggleSelect = (url: string) => {
    if (!onSelect) return;
    if (allowMultiple) {
      if (selectedUrls.includes(url)) {
        setSelectedUrls(selectedUrls.filter((u) => u !== url));
      } else {
        setSelectedUrls([...selectedUrls, url]);
      }
    } else {
      setSelectedUrls([url]);
    }
  };

  const handleFiles = async (files: File[]) => {
    setUploading(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadProductImage(f, "products")));
      toast.success(`Successfully uploaded ${urls.length} media file(s)!`);
      refetch();
      if (allowMultiple) {
        setSelectedUrls((prev) => [...prev, ...urls]);
      } else if (urls[0]) {
        setSelectedUrls([urls[0]]);
      }
    } catch (e) {
      toast.error((e as Error).message || "Failed to upload file.");
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = (url: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(url);
    toast.success("Image URL copied to clipboard!");
  };

  const confirmSelection = () => {
    if (onSelect && selectedUrls.length > 0) {
      onSelect(selectedUrls);
      setSelectedUrls([]);
      onOpenChange(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[88vh] p-0 overflow-hidden flex flex-col sm:rounded-xl bg-card border-border">
          <DialogHeader className="p-4 border-b border-border bg-muted/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center">
                  <ImageIcon className="size-4" />
                </div>
                <div>
                  <DialogTitle className="font-display text-2xl uppercase tracking-wider">
                    JxShoes Media Library
                  </DialogTitle>
                  <p className="text-[11px] text-muted-foreground">
                    Select from catalog library or drop new photography ({filtered.length} total assets)
                  </p>
                </div>
              </div>
              {onSelect && selectedUrls.length > 0 && (
                <Button size="sm" onClick={confirmSelection} className="uppercase tracking-wider font-semibold text-xs">
                  <Check className="size-3.5 mr-1" /> Use Selected ({selectedUrls.length})
                </Button>
              )}
            </div>
          </DialogHeader>

          {/* 100% Rock-Solid Drag & Drop Upload Zone */}
          <div className="p-4 border-b border-border bg-accent/25">
            <DragDropUpload
              onFilesSelected={handleFiles}
              isUploading={uploading}
              multiple={true}
              compact={true}
              label="Drag & drop new photography here to upload"
              sublabel="100% Drag & drop enabled • JPG, PNG, WebP up to 10MB"
            />
          </div>

          {/* Search bar */}
          <div className="px-4 py-2 border-b border-border flex items-center gap-2 bg-muted/20">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <Input
              placeholder="Search media by filename or asset URL..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="border-0 shadow-none focus-visible:ring-0 text-xs bg-transparent h-7"
            />
          </div>

          {/* Images Grid */}
          <div className="flex-1 overflow-y-auto p-4 min-h-[280px]">
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {filtered.map((url, idx) => {
                const isSelected = selectedUrls.includes(url);
                return (
                  <div
                    key={idx}
                    onClick={() => toggleSelect(url)}
                    className={`group relative aspect-[3/4] rounded-lg border overflow-hidden bg-muted cursor-pointer transition ${
                      isSelected
                        ? "ring-3 ring-primary border-primary shadow-sm"
                        : "hover:border-foreground/30"
                    }`}
                  >
                    <img
                      src={url}
                      alt="Media asset"
                      className="size-full object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />

                    {/* Selection Indicator */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full size-6 flex items-center justify-center shadow-md">
                        <Check className="size-3.5 stroke-[3]" />
                      </div>
                    )}

                    {/* Hover Actions */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between text-white">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditUrl(url);
                        }}
                        className="rounded bg-black/60 hover:bg-primary px-2 py-1 text-[10px] font-semibold flex items-center gap-1 transition"
                        title="Edit photo in studio"
                      >
                        <Sparkles className="size-3" /> Edit
                      </button>
                      <button
                        onClick={(e) => copyUrl(url, e)}
                        className="rounded bg-black/60 hover:bg-black/90 p-1 text-[10px] transition"
                        title="Copy image link"
                      >
                        <Copy className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No images found matching &quot;{q}&quot;.
              </div>
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-3 border-t border-border bg-muted/30 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {onSelect ? "Click photos to select for your catalog." : "Click image tools to edit or copy URL."}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              {onSelect && (
                <Button
                  size="sm"
                  onClick={confirmSelection}
                  disabled={selectedUrls.length === 0}
                  className="uppercase tracking-wider font-semibold text-xs"
                >
                  Confirm Selection ({selectedUrls.length})
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Embedded Photo Editor */}
      <PhotoEditorModal
        open={!!editUrl}
        onOpenChange={(op) => !op && setEditUrl(null)}
        imageUrl={editUrl}
        onSave={(newUrl) => {
          refetch();
          if (onSelect) {
            setSelectedUrls((prev) => [...prev, newUrl]);
          }
        }}
      />
    </>
  );
}
