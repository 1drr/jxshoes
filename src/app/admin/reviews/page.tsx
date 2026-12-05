"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BadgeCheck,
  Eye,
  EyeOff,
  MessageSquareQuote,
  Pencil,
  Search,
  Star,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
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

type ReviewRow = {
  id: string;
  product_id: string;
  rating: number;
  title: string;
  body: string;
  author_name: string;
  location: string;
  verified: boolean;
  approved: boolean;
  created_at: string;
  products: { name: string; slug: string } | null;
};

type Draft = {
  id: string;
  rating: number;
  title: string;
  body: string;
  author_name: string;
  location: string;
  verified: boolean;
};

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "approved", label: "Approved" },
  { value: "hidden", label: "Hidden" },
] as const;

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      className={`flex items-center gap-0.5 text-amber-500 ${className ?? ""}`}
      role="img"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`size-3.5 ${i < rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40"}`}
          aria-hidden
        />
      ))}
    </span>
  );
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function AdminReviewsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]["value"]>("all");
  const [rating, setRating] = useState<number | "all">("all");
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReviewRow | null>(null);

  const {
    data: reviews = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select(
          "id, product_id, rating, title, body, author_name, location, verified, approved, created_at, products(name, slug)"
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ReviewRow[];
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-reviews"] });

  const toggle = useMutation({
    mutationFn: async (r: ReviewRow) => {
      const { error } = await supabase.from("reviews").update({ approved: !r.approved }).eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: (_v, r) => {
      refresh();
      toast.success(r.approved ? "Review hidden from the storefront" : "Review approved and live");
    },
    onError: (e) => toast.error(e.message || "Could not update review"),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      setDeleteTarget(null);
      toast.success("Review deleted permanently");
    },
    onError: (e) => toast.error(e.message || "Could not delete review"),
  });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const { error } = await supabase
        .from("reviews")
        .update({
          rating: d.rating,
          title: d.title.trim(),
          body: d.body.trim(),
          author_name: d.author_name.trim(),
          location: d.location.trim(),
          verified: d.verified,
        })
        .eq("id", d.id);
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      setDraft(null);
      toast.success("Review updated");
    },
    onError: (e) => toast.error(e.message || "Could not update review"),
  });

  const stats = useMemo(() => {
    const total = reviews.length;
    const approved = reviews.filter((r) => r.approved).length;
    const avg = total ? reviews.reduce((s, r) => s + r.rating, 0) / total : 0;
    return { total, approved, hidden: total - approved, avg: Math.round(avg * 10) / 10 };
  }, [reviews]);

  const visible = useMemo(
    () =>
      reviews.filter((r) => {
        if (status === "approved" && !r.approved) return false;
        if (status === "hidden" && r.approved) return false;
        if (rating !== "all" && r.rating !== rating) return false;
        if (q) {
          const needle = q.toLowerCase();
          const hay = `${r.products?.name ?? ""} ${r.products?.slug ?? ""} ${r.author_name} ${r.title} ${r.body}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      }),
    [reviews, status, rating, q]
  );

  const openEdit = (r: ReviewRow) =>
    setDraft({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      author_name: r.author_name,
      location: r.location,
      verified: r.verified,
    });

  const saveDraft = () => {
    if (!draft) return;
    if (!draft.author_name.trim()) {
      toast.error("Author name is required");
      return;
    }
    if (draft.rating < 1 || draft.rating > 5) {
      toast.error("Rating must be between 1 and 5");
      return;
    }
    save.mutate(draft);
  };

  const statCards = [
    { label: "Total Reviews", value: String(stats.total) },
    { label: "Approved", value: String(stats.approved) },
    { label: "Hidden", value: String(stats.hidden) },
    { label: "Average Rating", value: stats.total ? `${stats.avg} ★` : "—" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 font-display text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
            <MessageSquareQuote className="size-3.5" /> Moderation
          </span>
        </div>
        <h1 className="text-4xl font-bold uppercase mt-1">Reviews Moderation</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Approve, hide or remove customer feedback — hidden reviews stay recoverable but vanish from the storefront.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm">
          <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-destructive">
            <TriangleAlert className="size-4" /> Could not load reviews
          </p>
          <p className="mt-1 text-muted-foreground">
            {error.message} — if the <code className="font-mono text-xs">approved</code> column is missing, apply
            drizzle/migrations/0014_review_moderation.sql first.
          </p>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {statCards.map((s) => (
              <div key={s.label} className="rounded-xl bg-card p-4 shadow-xs border border-border">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{s.label}</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 border-y border-border py-4 text-sm bg-card px-4 rounded-lg">
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setStatus(f.value)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    status === f.value ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(["all", 5, 4, 3, 2, 1] as const).map((r) => (
                <button
                  key={String(r)}
                  onClick={() => setRating(r)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    rating === r ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
                  }`}
                >
                  {r === "all" ? "All ratings" : `${r}★`}
                </button>
              ))}
            </div>
            <div className="sm:ml-auto relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search product, author, text…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-48 md:w-64 bg-muted/40 text-xs h-8 pl-7"
                aria-label="Search reviews"
              />
            </div>
          </div>

          {/* List */}
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl bg-card p-4 shadow-xs border ${
                    r.approved ? "border-border" : "border-dashed border-border opacity-80"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Stars rating={r.rating} />
                        {r.title ? (
                          <span className="font-semibold text-sm text-foreground truncate">{r.title}</span>
                        ) : (
                          <span className="text-xs italic text-muted-foreground">No title</span>
                        )}
                      </div>
                      {r.body && (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-2 max-w-3xl">
                          &ldquo;{r.body}&rdquo;
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        r.approved ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {r.approved ? "Live" : "Hidden"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    {r.products?.slug ? (
                      <Link
                        href={`/product/${r.products.slug}`}
                        target="_blank"
                        className="font-semibold text-primary hover:underline"
                      >
                        {r.products.name}
                      </Link>
                    ) : (
                      <span className="font-semibold">Unknown product</span>
                    )}
                    <span className="font-medium text-foreground/80">
                      {r.author_name}
                      {r.location ? ` · ${r.location}` : ""}
                    </span>
                    {r.verified && (
                      <span className="flex items-center gap-1 font-semibold text-emerald-700">
                        <BadgeCheck className="size-3.5" /> Verified
                      </span>
                    )}
                    <span>{fmtDate(r.created_at)}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs font-semibold px-2.5"
                      onClick={() => toggle.mutate(r)}
                      disabled={toggle.isPending}
                    >
                      {r.approved ? (
                        <>
                          <EyeOff className="size-3 mr-1" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="size-3 mr-1" /> Approve
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2"
                      onClick={() => openEdit(r)}
                    >
                      <Pencil className="size-3 mr-1" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2 ml-auto text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(r)}
                      aria-label={`Delete review by ${r.author_name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}

              {!visible.length && (
                <div className="mt-8 flex flex-col items-center gap-2 text-center">
                  <MessageSquareQuote className="size-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    No reviews {q || status !== "all" || rating !== "all" ? "match the current filters" : "yet"}.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Edit dialog */}
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-w-md bg-card border-border sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">Edit Review</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-3 pt-1">
              <div>
                <Label className="text-xs font-bold">Rating</Label>
                <div className="mt-1 flex gap-1.5" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={draft.rating === n}
                      onClick={() => setDraft({ ...draft, rating: n })}
                      className={`flex size-9 items-center justify-center rounded-md border text-xs font-bold ${
                        n <= draft.rating
                          ? "border-amber-500 bg-amber-500/10 text-amber-600"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {n}★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs font-bold">Title</Label>
                <Input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="mt-1"
                  placeholder="Review headline"
                  maxLength={140}
                />
              </div>
              <div>
                <Label className="text-xs font-bold">Body</Label>
                <Textarea
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  className="mt-1 min-h-[80px]"
                  placeholder="What the customer said…"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold">Author name</Label>
                  <Input
                    value={draft.author_name}
                    onChange={(e) => setDraft({ ...draft, author_name: e.target.value })}
                    className="mt-1"
                    placeholder="e.g. Rahim Ahmed"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold">Location</Label>
                  <Input
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    className="mt-1"
                    placeholder="e.g. Dhaka"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <Switch checked={draft.verified} onCheckedChange={(v) => setDraft({ ...draft, verified: v })} /> Verified
                purchase
              </label>
              <div className="flex justify-end gap-2 border-t pt-3">
                <Button variant="ghost" size="sm" onClick={() => setDraft(null)} className="text-xs uppercase">
                  Cancel
                </Button>
                <Button
                  onClick={saveDraft}
                  disabled={save.isPending}
                  className="uppercase tracking-wider font-bold text-xs h-9 px-6"
                >
                  {save.isPending ? "Saving…" : "Save Review"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border sm:rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl uppercase">Delete review?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the {deleteTarget?.rating}★ review by{" "}
              <strong className="text-foreground">{deleteTarget?.author_name}</strong>
              {deleteTarget?.products?.name ? ` on ${deleteTarget.products.name}` : ""}. This cannot be undone — hide
              it instead to keep it recoverable.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs uppercase">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 uppercase tracking-wider text-xs font-bold"
              disabled={del.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) del.mutate(deleteTarget.id);
              }}
            >
              {del.isPending ? "Deleting…" : "Delete Forever"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
