"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  FolderTree, 
  Plus, 
  Trash2, 
  ExternalLink, 
  ImageIcon, 
  Pencil, 
  Check, 
  ArrowUp, 
  ArrowDown, 
  Sparkles,
  ShoppingBag,
  Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { uploadProductImage } from "@/lib/admin";
import { categoriesQuery, slugify, type Category } from "@/lib/store";
import { parseSizeChart, serializeSizeChart, type SizeChartRow } from "@/lib/catalog";
import { SizeChartEditor } from "@/components/admin/SizeChartEditor";
import { DragDropUpload } from "@/components/admin/DragDropUpload";
import { MediaGalleryModal } from "@/components/admin/MediaGalleryModal";

export default function AdminCategoriesPage() {
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery({
    queryKey: ["admin-products-for-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("id, category_id");
      return data || [];
    },
  });

  const [newName, setNewName] = useState("");
  const [newImage, setNewImage] = useState<string | null>(null);
  const [newImageUploading, setNewImageUploading] = useState(false);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [activeTargetCategoryId, setActiveTargetCategoryId] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingChart, setEditingChart] = useState<SizeChartRow[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const getProductCount = (catId: string) => {
    return products.filter((p) => p.category_id === catId).length;
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter a category name.");
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from("categories").insert({
      name: newName.trim(),
      slug: slugify(newName),
      image_url: newImage || null,
      sort_order: cats.length + 1,
    });

    setIsSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Category "${newName}" created successfully!`);
    setNewName("");
    setNewImage(null);
    refresh();
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;

    // NOTE: never regenerate the slug on edit — the slug is the public URL
    // (/shop?category=<slug>) and is referenced by the header nav, sitemap and
    // bookmarks. Renaming a category must keep its URLs stable.
    const { error } = await supabase
      .from("categories")
      .update({
        name: editingCategory.name.trim(),
        image_url: editingCategory.image_url,
        size_chart: serializeSizeChart(editingChart),
      })
      .eq("id", editingCategory.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Category updated.");
    setEditingCategory(null);
    setEditingChart(null);
    refresh();
  };

  const handleCategoryImageUpload = async (catId: string, files: File[]) => {
    if (files.length === 0) return;
    try {
      const url = await uploadProductImage(files[0], "categories");
      const { error } = await supabase.from("categories").update({ image_url: url }).eq("id", catId);
      if (error) throw error;
      toast.success("Category cover updated!");
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleMoveSortOrder = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= cats.length) return;

    const currentCat = cats[index];
    const swapCat = cats[targetIndex];

    const currentOrder = currentCat.sort_order;
    const swapOrder = swapCat.sort_order;

    await supabase.from("categories").update({ sort_order: swapOrder }).eq("id", currentCat.id);
    await supabase.from("categories").update({ sort_order: currentOrder }).eq("id", swapCat.id);

    refresh();
  };

  const deleteCategory = async (cat: Category) => {
    const count = getProductCount(cat.id);
    if (
      !confirm(
        `Are you sure you want to delete "${cat.name}"? ${
          count > 0 ? `It currently contains ${count} active products.` : ""
        }`
      )
    ) {
      return;
    }

    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Category "${cat.name}" deleted.`);
    refresh();
  };

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
              JxShoes Collections
            </span>
          </div>
          <h1 className="text-4xl font-bold uppercase mt-1">Categories &amp; Departments</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize Men, Women, Unisex, Polo, Henley, and seasonal apparel lines with custom photography.
          </p>
        </div>

        <Link
          href="/shop"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary hover:underline self-start sm:self-center"
        >
          <Eye className="size-3.5" /> View Storefront Catalog
        </Link>
      </div>

      {/* Add New Category Box */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h2 className="font-display text-xl uppercase tracking-wider text-foreground mb-3 flex items-center gap-2">
          <Plus className="size-4 text-primary" /> Create New Apparel Collection
        </h2>

        <form onSubmit={handleAddCategory} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-bold">Category Title</Label>
              <Input
                placeholder="e.g. Winter Outerwear, Linen Drop, Casual Polos..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="mt-1 bg-muted/40 text-sm"
              />
              {newName && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Storefront URL: <code className="text-primary">/shop?category={slugify(newName)}</code>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-xs font-bold">Cover Photo (100% Drag &amp; Drop)</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[11px] uppercase tracking-wider text-primary"
                  onClick={() => {
                    setActiveTargetCategoryId("NEW");
                    setGalleryModalOpen(true);
                  }}
                >
                  <ImageIcon className="mr-1 size-3" /> Pick From Gallery
                </Button>
              </div>

              {newImage ? (
                <div className="relative aspect-[16/9] w-full max-w-xs rounded-lg overflow-hidden border border-border group bg-muted">
                  <img src={newImage} alt="Cover preview" className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setNewImage(null)}
                    className="absolute top-2 right-2 rounded-full bg-black/70 text-white p-1 text-xs hover:bg-destructive transition"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <DragDropUpload
                  compact={true}
                  isUploading={newImageUploading}
                  onFilesSelected={async (files) => {
                    if (files.length === 0) return;
                    setNewImageUploading(true);
                    try {
                      const url = await uploadProductImage(files[0], "categories");
                      setNewImage(url);
                      toast.success("Category image staged!");
                    } catch (e) {
                      toast.error((e as Error).message);
                    } finally {
                      setNewImageUploading(false);
                    }
                  }}
                  label="Drag & drop collection banner photo"
                  sublabel="JPG, PNG, WebP recommended"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-border">
            <Button
              type="submit"
              disabled={isSubmitting || !newName.trim()}
              className="uppercase tracking-wider font-semibold text-xs h-9 px-5"
            >
              <Plus className="mr-1 size-4" /> Save Collection
            </Button>
          </div>
        </form>
      </div>

      {/* Category List Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl uppercase tracking-wider">
            Live Collections ({cats.length})
          </h3>
          <span className="text-xs text-muted-foreground">
            Categories with products are automatically public on the storefront.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cats.map((cat, idx) => {
            const count = getProductCount(cat.id);
            return (
              <div
                key={cat.id}
                className="group rounded-xl border border-border bg-card p-4 shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Category Banner with Dropzone */}
                  <div className="relative aspect-[16/9] rounded-lg overflow-hidden bg-muted border border-border/80 mb-3">
                    {cat.image_url ? (
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="size-full flex flex-col items-center justify-center text-muted-foreground p-3 text-center">
                        <ImageIcon className="size-8 mb-1 opacity-50 text-primary" />
                        <span className="text-xs font-semibold">No Cover Image</span>
                        <span className="text-[10px]">Drag photo here to upload</span>
                      </div>
                    )}

                    {/* Quick drag & drop dropzone overlay on image */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                          handleCategoryImageUpload(cat.id, Array.from(e.dataTransfer.files));
                        }
                      }}
                      className="absolute inset-0 bg-primary/80 text-primary-foreground opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 gap-1 text-center"
                    >
                      <Sparkles className="size-5" />
                      <p className="text-xs font-bold uppercase tracking-wider">Drop Photo to Replace</p>
                      <div className="flex gap-1.5 mt-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-6 text-[10px] px-2 font-semibold uppercase pointer-events-auto"
                          onClick={() => {
                            setActiveTargetCategoryId(cat.id);
                            setGalleryModalOpen(true);
                          }}
                        >
                          Gallery
                        </Button>
                      </div>
                    </div>

                    {/* Badge */}
                    <div className="absolute top-2 left-2 flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-xs">
                      <ShoppingBag className="size-3 text-primary-foreground" />
                      {count} {count === 1 ? "Product" : "Products"}
                    </div>
                  </div>

                  {/* Category Info */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-base text-foreground leading-snug">
                        {cat.name}
                      </h4>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">
                        /{cat.slug}
                      </p>
                    </div>

                    {/* Reorder Buttons */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSortOrder(idx, "up")}
                        className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30 transition"
                        title="Move Up in Storefront Menu"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === cats.length - 1}
                        onClick={() => handleMoveSortOrder(idx, "down")}
                        className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30 transition"
                        title="Move Down in Storefront Menu"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                  <Link
                    href={`/shop?category=${cat.slug}`}
                    target="_blank"
                    className="flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    <ExternalLink className="size-3" /> View In Shop
                  </Link>

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs px-2.5"
                      onClick={() => {
                        setEditingCategory(cat);
                        setEditingChart(parseSizeChart(cat.size_chart));
                      }}
                    >
                      <Pencil className="size-3 mr-1" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => deleteCategory(cat)}
                      title="Delete Category"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Category Modal */}
      <Dialog open={!!editingCategory} onOpenChange={(op) => !op && setEditingCategory(null)}>
        <DialogContent className="max-w-md bg-card sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase tracking-wider">
              Edit Category
            </DialogTitle>
          </DialogHeader>

          {editingCategory && (
            <form onSubmit={handleUpdateCategory} className="space-y-4 pt-2">
              <div>
                <Label className="text-xs font-bold">Category Name</Label>
                <Input
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      name: e.target.value,
                    })
                  }
                  className="mt-1 bg-muted/40"
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Cover Photo (100% Drag &amp; Drop)</Label>
                {editingCategory.image_url ? (
                  <div className="relative aspect-[16/9] w-full rounded-lg overflow-hidden border border-border mt-1">
                    <img
                      src={editingCategory.image_url}
                      alt="Category"
                      className="size-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCategory({
                          ...editingCategory,
                          image_url: null,
                        })
                      }
                      className="absolute top-2 right-2 rounded-full bg-black/75 p-1 text-white hover:bg-destructive transition"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <DragDropUpload
                    compact={true}
                    onFilesSelected={async (files) => {
                      if (files.length === 0) return;
                      const url = await uploadProductImage(files[0], "categories");
                      setEditingCategory({
                        ...editingCategory,
                        image_url: url,
                      });
                    }}
                    label="Drop category photo here"
                  />
                )}
              </div>

              <div>
                <Label className="text-xs font-bold">Category Size Chart (inches)</Label>
                <div className="mt-1">
                  <SizeChartEditor
                    value={editingChart}
                    onChange={setEditingChart}
                    title="Category Default Size Chart (inches)"
                    hint="Products without their own chart automatically show this on the product page."
                    emptyHint="No category chart — products will use the built-in standard fit curve."
                    clearLabel="Clear (use standard curve)"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" onClick={() => {
                  setEditingCategory(null);
                  setEditingChart(null);
                }}>
                  Cancel
                </Button>
                <Button type="submit" className="uppercase tracking-wider font-semibold text-xs">
                  Save Changes
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Media Gallery Selector */}
      <MediaGalleryModal
        open={galleryModalOpen}
        onOpenChange={setGalleryModalOpen}
        allowMultiple={false}
        onSelect={async (urls) => {
          if (urls.length === 0) return;
          const selectedUrl = urls[0];
          if (activeTargetCategoryId === "NEW") {
            setNewImage(selectedUrl);
          } else if (activeTargetCategoryId) {
            await supabase
              .from("categories")
              .update({ image_url: selectedUrl })
              .eq("id", activeTargetCategoryId);
            toast.success("Category image updated from gallery!");
            refresh();
          }
          setActiveTargetCategoryId(null);
        }}
      />
    </div>
  );
}
