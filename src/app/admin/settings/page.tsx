"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Truck, 
  Smartphone, 
  Share2, 
  ShieldCheck, 
  Building2, 
  KeyRound, 
  Save, 
  CheckCircle2, 
  Users, 
  Sparkles,
  Image as ImageIcon,
  FolderOpen,
  Trash2,
  Film
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminUpdateSettings } from "@/lib/admin-data";
import { getSession } from "@/lib/auth";
import { settingsQuery } from "@/lib/store";
import { uploadProductImage } from "@/lib/admin";
import { DragDropUpload } from "@/components/admin/DragDropUpload";
import { MediaGalleryModal } from "@/components/admin/MediaGalleryModal";
import { TeamTab } from "@/components/admin/TeamTab";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery(settingsQuery);

  const [inside, setInside] = useState("");
  const [outside, setOutside] = useState("");
  const [bkash, setBkash] = useState("");
  const [pixel, setPixel] = useState("");
  const [activeTab, setActiveTab] = useState<"logistics" | "payment" | "marketing" | "vault" | "brand" | "team">("logistics");
  const [saving, setSaving] = useState(false);

  // ── Brand, media & customer-care fields (0009 settings columns) ──
  type BrandForm = {
    brand_name: string;
    tagline: string;
    hotline_phone: string;
    contact_email: string;
    whatsapp_number: string;
    shop_address: string;
    business_hours: string;
    facebook_username: string;
    instagram_username: string;
    tiktok_username: string;
    logo_url: string;
    favicon_url: string;
    default_og_url: string;
    hero_media_url: string;
    hero_media_type: string;
    invoice_signature_url: string;
    gsc_verification: string;
  };
  type MediaFieldKey = "logo_url" | "favicon_url" | "default_og_url" | "invoice_signature_url" | "hero_media_url";

  const emptyBrand: BrandForm = {
    brand_name: "",
    tagline: "",
    hotline_phone: "",
    contact_email: "",
    whatsapp_number: "",
    shop_address: "",
    business_hours: "",
    facebook_username: "",
    instagram_username: "",
    tiktok_username: "",
    logo_url: "",
    favicon_url: "",
    default_og_url: "",
    hero_media_url: "",
    hero_media_type: "",
    invoice_signature_url: "",
    gsc_verification: "",
  };

  const [brand, setBrand] = useState<BrandForm>(emptyBrand);
  const [brandLoaded, setBrandLoaded] = useState(false);
  const [pickerField, setPickerField] = useState<MediaFieldKey | null>(null);
  const [mediaUploading, setMediaUploading] = useState(false);

  const setBrandField = (k: keyof BrandForm, v: string) => setBrand((b) => ({ ...b, [k]: v }));

  useEffect(() => {
    if (data) {
      setInside(String(data.delivery_inside_dhaka));
      setOutside(String(data.delivery_outside_dhaka));
      setBkash(data.bkash_number);
      setPixel(data.meta_pixel_id ?? "");
      // Brand/media fields are NOT taken from this row — they live in D1
      // (the ops binding) and are loaded from /api/admin/brand-settings below.
    }
  }, [data]);

  // Load brand, media & customer-care fields from the D1-backed admin API.
  useEffect(() => {
    (async () => {
      try {
        const session = await getSession();
        const token = session?.accessToken;
        if (!token) return;
        const res = await fetch("/api/admin/brand-settings", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return; // keep empty defaults; save stays disabled for brand fields
        const json = await res.json().catch(() => null);
        if (json?.settings) setBrand((b) => ({ ...b, ...json.settings }));
        setBrandLoaded(true);
      } catch {
        // network failure — brand fields stay empty and won't be saved over
      }
    })();
  }, []);

  /** Uploads one media file and assigns it to the given brand field. */
  const uploadMediaFor = async (k: MediaFieldKey, files: File[]) => {
    if (files.length === 0) return;
    setMediaUploading(true);
    try {
      const url = await uploadProductImage(files[0], "media");
      setBrandField(k, url);
      toast.success("Media uploaded and set.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setMediaUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);

    // Brand/media fields live in the D1 ops binding — saved via the admin API so
    // values are re-sanitized server-side. Legacy fields (delivery charges,
    // bKash number, pixel) keep their original Supabase path.
    const brandPayload = {
      brand_name: brand.brand_name.trim(),
      tagline: brand.tagline.trim(),
      hotline_phone: brand.hotline_phone.trim(),
      contact_email: brand.contact_email.trim(),
      whatsapp_number: brand.whatsapp_number.replace(/[^\d+]/g, ""),
      shop_address: brand.shop_address.trim(),
      business_hours: brand.business_hours.trim(),
      facebook_username: brand.facebook_username.trim().replace(/^@+/, ""),
      instagram_username: brand.instagram_username.trim().replace(/^@+/, ""),
      tiktok_username: brand.tiktok_username.trim().replace(/^@+/, ""),
      logo_url: brand.logo_url.trim(),
      favicon_url: brand.favicon_url.trim(),
      default_og_url: brand.default_og_url.trim(),
      hero_media_url: brand.hero_media_url.trim(),
      hero_media_type: brand.hero_media_url.trim() ? brand.hero_media_type || "image" : "",
      invoice_signature_url: brand.invoice_signature_url.trim(),
      gsc_verification: brand.gsc_verification.trim(),
    };

    const session = await getSession();
    const token = session?.accessToken;

    const [legacyRes, brandRes] = await Promise.all([
      adminUpdateSettings({
        delivery_inside_dhaka: Number(inside),
        delivery_outside_dhaka: Number(outside),
        bkash_number: bkash.trim(),
        meta_pixel_id: pixel.replace(/\D/g, ""),
      })
        .then(() => ({ error: null as string | null }))
        .catch((e: Error) => ({ error: e.message })),
      token && brandLoaded
        ? fetch("/api/admin/brand-settings", {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify(brandPayload),
          })
            .then(async (r) => ({ ok: r.ok, json: await r.json().catch(() => null) }))
            .catch(() => ({ ok: false as const, json: null }))
        : Promise.resolve({ ok: false as const, json: null }),
    ]);

    setSaving(false);

    const legacyError = legacyRes.error;
    const brandError =
      token && brandLoaded
        ? brandRes.ok
          ? null
          : ((brandRes.json?.error as string | undefined) ?? "Brand settings could not be saved.")
        : null;

    if (!token || !brandLoaded) {
      toast.info("Brand fields were not loaded, so they were not saved — reload the page and try again.");
    }
    if (legacyError) toast.error(`Store settings: ${legacyError}`);
    if (brandError) toast.error(`Brand settings: ${brandError}`);
    if (legacyError || brandError) return;

    toast.success("All settings & vault credentials saved successfully!");
    qc.invalidateQueries({ queryKey: ["settings"] });
  };

  /** Compact preview + URL + gallery/upload controls for one media settings field. */
  const mediaField = (k: MediaFieldKey, label: string, hint: string, isHero = false) => (
    <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2.5">
      <div className="flex items-center justify-between">
        <Label className="font-bold text-xs">{label}</Label>
        {isHero && brand.hero_media_type === "video" && (
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-primary">
            <Film className="size-3" /> Video
          </span>
        )}
      </div>
      <div className="flex items-start gap-3">
        <div className="size-16 rounded-md bg-card border border-border overflow-hidden shrink-0 flex items-center justify-center">
          {brand[k] ? (
            isHero && brand.hero_media_type === "video" ? (
              <video src={brand.hero_media_url} className="size-full object-cover" autoPlay muted loop playsInline />
            ) : (
              <img src={brand[k]} alt={label} className="size-full object-contain" />
            )
          ) : (
            <ImageIcon className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <Input
            value={brand[k]}
            onChange={(e) => setBrandField(k, e.target.value)}
            placeholder="https://res.cloudinary.com/…"
            className="bg-card font-mono text-[11px] h-8"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 text-[11px]"
              onClick={() => setPickerField(k)}
            >
              <FolderOpen className="mr-1 size-3" /> Gallery
            </Button>
            {brand[k] && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 text-[11px] text-destructive hover:text-destructive"
                onClick={() => setBrandField(k, "")}
              >
                <Trash2 className="mr-1 size-3" /> Clear
              </Button>
            )}
          </div>
        </div>
      </div>
      {isHero && brand.hero_media_url && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Label className="text-[11px] font-bold">Hero type:</Label>
          {(["image", "video"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setBrandField("hero_media_type", t)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide border transition ${
                (brand.hero_media_type || "image") === t
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:bg-muted"
              }`}
            >
              {t === "image" ? "Image / GIF" : "Video (muted loop)"}
            </button>
          ))}
        </div>
      )}
      <DragDropUpload
        compact
        multiple={false}
        allowVideo={isHero}
        isUploading={mediaUploading}
        label={isHero ? "Hero image/GIF/video upload" : `${label} upload`}
        onFilesSelected={(files) => uploadMediaFor(k, files)}
      />
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
              {brand.brand_name.trim() || DEFAULT_BRAND_NAME} Global Settings
            </span>
          </div>
          <h1 className="text-4xl font-bold uppercase mt-1">Store Settings &amp; Configuration</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure delivery charges, bKash advance numbers, Meta pixels, and enterprise API keys.
          </p>
        </div>

        <Button
          onClick={save}
          disabled={saving}
          className="uppercase tracking-wider font-semibold text-xs h-9 px-5 shrink-0"
        >
          <Save className="mr-1.5 size-4" /> {saving ? "Saving…" : "Save Settings"}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab("logistics")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
            activeTab === "logistics"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Truck className="size-3.5" /> Delivery &amp; Logistics
        </button>
        <button
          onClick={() => setActiveTab("payment")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
            activeTab === "payment"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Smartphone className="size-3.5" /> bKash MFS Engine
        </button>
        <button
          onClick={() => setActiveTab("marketing")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
            activeTab === "marketing"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Share2 className="size-3.5" /> Meta Pixel &amp; Tracking
        </button>
        <button
          onClick={() => setActiveTab("vault")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
            activeTab === "vault"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <KeyRound className="size-3.5" /> API Keys &amp; Vault
        </button>
        <button
          onClick={() => setActiveTab("brand")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
            activeTab === "brand"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Building2 className="size-3.5" /> Brand Identity &amp; Support
        </button>
        <button
          onClick={() => setActiveTab("team")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
            activeTab === "team"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Users className="size-3.5" /> Team
        </button>
      </div>

      {/* Logistics Tab */}
      {activeTab === "logistics" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                Nationwide Delivery Rates
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Automatically calculated on customer checkout and order verification based on delivery zone.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-xs">Inside Dhaka Delivery (BDT)</Label>
                  <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                    Metro Zone
                  </span>
                </div>
                <Input
                  type="number"
                  value={inside}
                  onChange={(e) => setInside(e.target.value)}
                  className="bg-card font-mono text-sm"
                  placeholder="70"
                />
                <p className="text-[11px] text-muted-foreground">
                  Covers all Dhaka North &amp; South City Corporation addresses (Estimated 24-48h).
                </p>
              </div>

              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-xs">Outside Dhaka Delivery (BDT)</Label>
                  <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                    Sub-districts &amp; Divisional
                  </span>
                </div>
                <Input
                  type="number"
                  value={outside}
                  onChange={(e) => setOutside(e.target.value)}
                  className="bg-card font-mono text-sm"
                  placeholder="130"
                />
                <p className="text-[11px] text-muted-foreground">
                  Covers all 63 other districts across Bangladesh (Estimated 48-72h).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Tab */}
      {activeTab === "payment" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                  bKash Advance Delivery Charge Verification
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Customers pay delivery charge via bKash &quot;Send Money&quot; to confirm their order and prevent fake COD orders.
                </p>
              </div>
              <span className="size-8 rounded-lg bg-pink-500/10 text-pink-600 font-bold flex items-center justify-center text-sm">
                bK
              </span>
            </div>

            <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2 max-w-lg">
              <Label className="font-bold text-xs">bKash Account Number</Label>
              <Input
                value={bkash}
                onChange={(e) => setBkash(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="bg-card font-mono text-sm"
              />
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Shown to shoppers on the order confirmation screen and payment instructions page. Only public via secure RPC.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Marketing Tab */}
      {activeTab === "marketing" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                Meta (Facebook) Pixel &amp; CAPI
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tracks ViewContent, AddToCart, InitiateCheckout, and Purchase events for Facebook &amp; Instagram ad campaigns.
              </p>
            </div>

            <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2 max-w-lg">
              <div className="flex items-center justify-between">
                <Label className="font-bold text-xs">Meta Pixel ID</Label>
                {pixel ? (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                    <CheckCircle2 className="size-3" /> Active
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground">Disabled</span>
                )}
              </div>
              <Input
                value={pixel}
                onChange={(e) => setPixel(e.target.value)}
                placeholder="123456789012345"
                inputMode="numeric"
                className="bg-card font-mono text-sm"
              />
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Copy Pixel ID from Meta Events Manager. Leave blank to disable client-side ad tracking.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Security Vault Tab — encrypted vault pointer (credentials never live in the browser) */}
      {activeTab === "vault" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-foreground">
                    Encrypted Credential Vault
                  </span>
                  <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary uppercase shrink-0">
                    AES-256-GCM
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
                  Production credentials are encrypted at rest in the ops database and unlocked
                  only with the master PIN. They are never stored in this browser — there is no
                  client-side vault.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
              Where credentials are managed
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <Link
                href="/admin/payments"
                className="rounded-lg border border-border p-4 bg-muted/20 hover:bg-muted/40 transition space-y-1.5"
              >
                <p className="font-bold text-xs uppercase tracking-wide text-primary">Payment Gateways</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  bKash, Nagad, SSLCOMMERZ &amp; COD merchant credentials — encrypted vault with
                  master PIN unlock.
                </p>
              </Link>
              <Link
                href="/admin/courier"
                className="rounded-lg border border-border p-4 bg-muted/20 hover:bg-muted/40 transition space-y-1.5"
              >
                <p className="font-bold text-xs uppercase tracking-wide text-primary">Courier Services</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Steadfast, Pathao, RedX &amp; Paperfly API keys — encrypted vault with master PIN
                  unlock.
                </p>
              </Link>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-1.5">
                <p className="font-bold text-xs uppercase tracking-wide text-primary">Infrastructure Secrets</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Cloudflare API token, Supabase service-role key, Cloudinary URL and the vault
                  encryption key are encrypted Workers secrets on the server — provisioned during
                  deployment, never entered in this panel.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Brand Identity Tab — live, settings-driven (0009) */}
      {activeTab === "brand" && (
        <div className="space-y-4">
          {/* Brand */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                Brand
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Name &amp; motto shown across the storefront, invoices and metadata.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Brand Name</Label>
                <Input
                  value={brand.brand_name}
                  onChange={(e) => setBrandField("brand_name", e.target.value)}
                  placeholder={DEFAULT_BRAND_NAME}
                  className="bg-card text-sm"
                />
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Tagline / Motto</Label>
                <Input
                  value={brand.tagline}
                  onChange={(e) => setBrandField("tagline", e.target.value)}
                  placeholder="Contemporary Bangladeshi Lifestyle & Apparel"
                  className="bg-card text-sm"
                />
              </div>
            </div>
          </div>

          {/* Customer care */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                Customer Care
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Contact page, footer, WhatsApp deep-links and invoices all read these values.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Hotline Phone</Label>
                <Input
                  value={brand.hotline_phone}
                  onChange={(e) => setBrandField("hotline_phone", e.target.value)}
                  placeholder="+880 1700-000000"
                  className="bg-card font-mono text-sm"
                />
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Contact Email</Label>
                <Input
                  type="email"
                  value={brand.contact_email}
                  onChange={(e) => setBrandField("contact_email", e.target.value)}
                  placeholder="care@example.com"
                  className="bg-card font-mono text-sm"
                />
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">WhatsApp Number</Label>
                <Input
                  value={brand.whatsapp_number}
                  onChange={(e) => setBrandField("whatsapp_number", e.target.value)}
                  placeholder="8801700000000 (with country code, no +)"
                  className="bg-card font-mono text-sm"
                />
                <p className="text-[11px] text-muted-foreground">Used for wa.me deep-links.</p>
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Business Hours</Label>
                <Input
                  value={brand.business_hours}
                  onChange={(e) => setBrandField("business_hours", e.target.value)}
                  placeholder="10:00 AM – 10:00 PM (Daily)"
                  className="bg-card text-sm"
                />
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2 sm:col-span-2">
                <Label className="font-bold text-xs">Shop Address</Label>
                <Textarea
                  value={brand.shop_address}
                  onChange={(e) => setBrandField("shop_address", e.target.value)}
                  placeholder={"House 00, Road 00, Area Name\nDhaka 0000, Bangladesh"}
                  rows={3}
                  className="bg-card text-sm"
                />
              </div>
            </div>
          </div>

          {/* Social */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                Social Profiles
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Usernames only (leading @ is stripped automatically). Leave empty to hide the link.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Facebook</Label>
                <Input
                  value={brand.facebook_username}
                  onChange={(e) => setBrandField("facebook_username", e.target.value)}
                  placeholder="yourhandle"
                  className="bg-card font-mono text-sm"
                />
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">Instagram</Label>
                <Input
                  value={brand.instagram_username}
                  onChange={(e) => setBrandField("instagram_username", e.target.value)}
                  placeholder="yourhandle"
                  className="bg-card font-mono text-sm"
                />
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2">
                <Label className="font-bold text-xs">TikTok</Label>
                <Input
                  value={brand.tiktok_username}
                  onChange={(e) => setBrandField("tiktok_username", e.target.value)}
                  placeholder="yourhandle"
                  className="bg-card font-mono text-sm"
                />
              </div>
            </div>
          </div>

          {/* Media */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                Media &amp; Identity
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Logo, favicon, share image, invoice signature and homepage hero. Upload a file or pick from the media gallery.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
              {mediaField("logo_url", "Logo", "Header & invoice brand block. Wide transparent PNG recommended.")}
              {mediaField("favicon_url", "Favicon", "Browser tab icon. Square PNG 512×512 recommended.")}
              {mediaField("default_og_url", "Default OG Image", "Social share image when a page has none. 1200×630 recommended.")}
              {mediaField("invoice_signature_url", "Authorized Signature", "Signature image printed above 'Authorized Signatory' on invoices.")}
              <div className="lg:col-span-2">
                {mediaField("hero_media_url", "Homepage Hero Media", "Image, GIF or short muted video. 16:7 wide crop recommended.", true)}
              </div>
            </div>
          </div>

          {/* SEO */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-xl uppercase tracking-wider text-foreground">
                SEO / Search Console
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Google Search Console verification content value (used in the site meta tag).
              </p>
            </div>
            <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-2 max-w-lg">
              <Label className="font-bold text-xs">GSC Verification Code</Label>
              <Input
                value={brand.gsc_verification}
                onChange={(e) => setBrandField("gsc_verification", e.target.value)}
                placeholder="google-site-verification=… content value"
                className="bg-card font-mono text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Team Tab */}
      {activeTab === "team" && <TeamTab />}

      {/* Bottom Save Action */}
      <div className="flex justify-end pt-3">
        <Button
          onClick={save}
          disabled={saving}
          className="uppercase tracking-wider font-semibold text-xs h-10 px-6"
        >
          <Save className="mr-1.5 size-4" /> {saving ? "Saving…" : "Save All Settings"}
        </Button>
      </div>

      {/* Shared media gallery picker for brand media fields */}
      <MediaGalleryModal
        open={pickerField !== null}
        onOpenChange={(op) => {
          if (!op) setPickerField(null);
        }}
        onSelect={(urls) => {
          if (pickerField && urls[0]) {
            setBrandField(pickerField, urls[0]);
            toast.success("Media picked from gallery.");
          }
          setPickerField(null);
        }}
      />

    </div>
  );
}
