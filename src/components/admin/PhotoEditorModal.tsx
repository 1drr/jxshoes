"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { 
  RotateCw, 
  RotateCcw, 
  FlipHorizontal, 
  FlipVertical, 
  Crop, 
  Sliders, 
  Sparkles, 
  Check, 
  X, 
  Loader2, 
  Undo2, 
  Download,
  Image as ImageIcon
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { uploadProductImage } from "@/lib/admin";
import { toast } from "sonner";

interface PhotoEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string | null;
  onSave: (savedUrl: string) => void;
}

type AspectRatio = "free" | "1:1" | "3:4" | "4:5" | "16:9";

const PRESET_FILTERS = [
  { id: "normal", name: "Normal", b: 0, c: 0, s: 0, w: 0 },
  { id: "studio", name: "Studio Clean", b: 12, c: 15, s: 5, w: 2 },
  { id: "warm", name: "Warm Cotton", b: 5, c: 10, s: 15, w: 25 },
  { id: "cool", name: "Cool Breeze", b: 5, c: 10, s: 10, w: -20 },
  { id: "vibrant", name: "Vibrant Pop", b: 8, c: 25, s: 35, w: 5 },
  { id: "noir", name: "Noir (B&W)", b: -5, c: 30, s: -100, w: 0 },
];

export function PhotoEditorModal({
  open,
  onOpenChange,
  imageUrl,
  onSave,
}: PhotoEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Transformations
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspect, setAspect] = useState<AspectRatio>("free");

  // Adjustments
  const [brightness, setBrightness] = useState(0); // -100 to 100
  const [contrast, setContrast] = useState(0); // -100 to 100
  const [saturation, setSaturation] = useState(0); // -100 to 100
  const [warmth, setWarmth] = useState(0); // -100 to 100
  const [activeTab, setActiveTab] = useState<"adjust" | "crop" | "filter">("adjust");

  // Load image when URL changes
  useEffect(() => {
    if (!open || !imageUrl) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setLoadedImg(img);
      resetEdits();
    };
    img.onerror = () => {
      toast.error("Failed to load image for editing.");
    };
    img.src = imageUrl;
  }, [open, imageUrl]);

  const resetEdits = () => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspect("free");
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
    setWarmth(0);
  };

  // Render to canvas with current transformations and filters
  const renderCanvas = useCallback(() => {
    if (!canvasRef.current || !loadedImg) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let srcW = loadedImg.naturalWidth || loadedImg.width;
    let srcH = loadedImg.naturalHeight || loadedImg.height;

    // Calculate crop dimensions based on aspect ratio
    let cropW = srcW;
    let cropH = srcH;
    let cropX = 0;
    let cropY = 0;

    if (aspect === "1:1") {
      const size = Math.min(srcW, srcH);
      cropW = size;
      cropH = size;
      cropX = (srcW - size) / 2;
      cropY = (srcH - size) / 2;
    } else if (aspect === "3:4") {
      const targetRatio = 3 / 4;
      if (srcW / srcH > targetRatio) {
        cropW = srcH * targetRatio;
        cropX = (srcW - cropW) / 2;
      } else {
        cropH = srcW / targetRatio;
        cropY = (srcH - cropH) / 2;
      }
    } else if (aspect === "4:5") {
      const targetRatio = 4 / 5;
      if (srcW / srcH > targetRatio) {
        cropW = srcH * targetRatio;
        cropX = (srcW - cropW) / 2;
      } else {
        cropH = srcW / targetRatio;
        cropY = (srcH - cropH) / 2;
      }
    } else if (aspect === "16:9") {
      const targetRatio = 16 / 9;
      if (srcW / srcH > targetRatio) {
        cropW = srcH * targetRatio;
        cropX = (srcW - cropW) / 2;
      } else {
        cropH = srcW / targetRatio;
        cropY = (srcH - cropH) / 2;
      }
    }

    // Canvas size depends on rotation (90 or 270 flips width and height)
    const isRotatedQuarter = rotation === 90 || rotation === 270;
    canvas.width = isRotatedQuarter ? cropH : cropW;
    canvas.height = isRotatedQuarter ? cropW : cropH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    // Move origin to canvas center
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    // Apply color filters via CSS filter string on context
    const bVal = 100 + brightness;
    const cVal = 100 + contrast;
    const sVal = 100 + saturation;
    const sepiaVal = warmth > 0 ? warmth * 0.4 : 0;
    const hueVal = warmth < 0 ? warmth * 0.5 : 0;

    ctx.filter = `brightness(${bVal}%) contrast(${cVal}%) saturate(${sVal}%) sepia(${sepiaVal}%) hue-rotate(${hueVal}deg)`;

    // Draw the cropped source image centered
    ctx.drawImage(
      loadedImg,
      cropX,
      cropY,
      cropW,
      cropH,
      -cropW / 2,
      -cropH / 2,
      cropW,
      cropH
    );

    ctx.restore();
  }, [loadedImg, rotation, flipH, flipV, aspect, brightness, contrast, saturation, warmth]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const handleApplyPreset = (filter: (typeof PRESET_FILTERS)[0]) => {
    setBrightness(filter.b);
    setContrast(filter.c);
    setSaturation(filter.s);
    setWarmth(filter.w);
  };

  const handleSave = async () => {
    if (!canvasRef.current) return;
    setIsProcessing(true);

    try {
      const canvas = canvasRef.current;
      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            toast.error("Failed to render canvas image.");
            setIsProcessing(false);
            return;
          }
          const file = new File([blob], `edited-${Date.now()}.jpg`, { type: "image/jpeg" });
          const uploadedUrl = await uploadProductImage(file);
          toast.success("Image successfully edited and saved!");
          onSave(uploadedUrl);
          setIsProcessing(false);
          onOpenChange(false);
        },
        "image/jpeg",
        0.92
      );
    } catch (e) {
      toast.error((e as Error).message || "Error saving edited image.");
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] p-0 overflow-y-auto sm:rounded-xl bg-card">
        <DialogHeader className="p-4 border-b bg-muted/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="size-5 text-primary shrink-0" />
              <DialogTitle className="font-display text-lg sm:text-2xl uppercase truncate">Professional Photo Studio</DialogTitle>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" variant="ghost" onClick={resetEdits}>
                <Undo2 className="size-4 mr-1" /> Reset
              </Button>
              <Button size="sm" onClick={handleSave} disabled={isProcessing}>
                {isProcessing ? (
                  <>
                    <Loader2 className="size-4 animate-spin mr-1" /> Saving...
                  </>
                ) : (
                  <>
                    <Check className="size-4 mr-1" /> Save &amp; Apply
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:max-h-[75vh] overflow-y-auto">
          {/* Main Canvas Workspace */}
          <div className="md:col-span-2 p-6 flex flex-col items-center justify-center bg-muted/20 overflow-auto min-h-[360px]">
            <div className="relative border rounded-lg shadow-sm bg-card p-2 max-w-full max-h-[500px] flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[460px] object-contain rounded"
              />
            </div>

            {/* Quick Canvas Toolbar */}
            <div className="mt-4 flex flex-wrap items-center gap-2 bg-card border rounded-full px-3 py-1.5 shadow-xs">
              <Button
                size="icon"
                variant="ghost"
                className="size-8"
                onClick={() => setRotation((r) => (r + 270) % 360)}
                title="Rotate counter-clockwise 90°"
              >
                <RotateCcw className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-8"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title="Rotate clockwise 90°"
              >
                <RotateCw className="size-4" />
              </Button>
              <span className="h-4 w-px bg-border" />
              <Button
                size="icon"
                variant="ghost"
                className={`size-8 ${flipH ? "bg-accent text-primary" : ""}`}
                onClick={() => setFlipH(!flipH)}
                title="Flip Horizontal"
              >
                <FlipHorizontal className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className={`size-8 ${flipV ? "bg-accent text-primary" : ""}`}
                onClick={() => setFlipV(!flipV)}
                title="Flip Vertical"
              >
                <FlipVertical className="size-4" />
              </Button>
            </div>
          </div>

          {/* Right Control Panel */}
          <div className="p-5 flex flex-col justify-between overflow-y-auto">
            <div>
              {/* Tab Selector */}
              <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => setActiveTab("adjust")}
                  className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                    activeTab === "adjust" ? "bg-card shadow-xs text-primary font-bold" : "text-muted-foreground"
                  }`}
                >
                  <Sliders className="size-3.5" /> Adjust
                </button>
                <button
                  onClick={() => setActiveTab("crop")}
                  className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                    activeTab === "crop" ? "bg-card shadow-xs text-primary font-bold" : "text-muted-foreground"
                  }`}
                >
                  <Crop className="size-3.5" /> Aspect
                </button>
                <button
                  onClick={() => setActiveTab("filter")}
                  className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                    activeTab === "filter" ? "bg-card shadow-xs text-primary font-bold" : "text-muted-foreground"
                  }`}
                >
                  <Sparkles className="size-3.5" /> Filters
                </button>
              </div>

              {/* Adjust Tab Content */}
              {activeTab === "adjust" && (
                <div className="mt-6 space-y-5 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>Brightness</span>
                      <span className="text-muted-foreground">{brightness > 0 ? `+${brightness}` : brightness}</span>
                    </div>
                    <Slider
                      min={-100}
                      max={100}
                      step={1}
                      value={[brightness]}
                      onValueChange={(val) => setBrightness(val[0])}
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>Contrast</span>
                      <span className="text-muted-foreground">{contrast > 0 ? `+${contrast}` : contrast}</span>
                    </div>
                    <Slider
                      min={-100}
                      max={100}
                      step={1}
                      value={[contrast]}
                      onValueChange={(val) => setContrast(val[0])}
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>Saturation</span>
                      <span className="text-muted-foreground">{saturation > 0 ? `+${saturation}` : saturation}</span>
                    </div>
                    <Slider
                      min={-100}
                      max={100}
                      step={1}
                      value={[saturation]}
                      onValueChange={(val) => setSaturation(val[0])}
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>Warmth &amp; Tone</span>
                      <span className="text-muted-foreground">{warmth > 0 ? `+${warmth}` : warmth}</span>
                    </div>
                    <Slider
                      min={-100}
                      max={100}
                      step={1}
                      value={[warmth]}
                      onValueChange={(val) => setWarmth(val[0])}
                    />
                  </div>
                </div>
              )}

              {/* Crop Aspect Tab Content */}
              {activeTab === "crop" && (
                <div className="mt-6 space-y-3">
                  <p className="text-xs text-muted-foreground">Select an e-commerce aspect ratio preset:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "free", label: "Original (Free)" },
                      { id: "1:1", label: "1:1 Square" },
                      { id: "3:4", label: "3:4 Fashion Look" },
                      { id: "4:5", label: "4:5 Social Feed" },
                      { id: "16:9", label: "16:9 Banner" },
                    ].map((asp) => (
                      <button
                        key={asp.id}
                        onClick={() => setAspect(asp.id as AspectRatio)}
                        className={`rounded-lg border p-3 text-left transition ${
                          aspect === asp.id
                            ? "border-primary bg-secondary text-primary font-bold shadow-xs"
                            : "hover:bg-muted"
                        }`}
                      >
                        <p className="text-xs">{asp.label}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Filters Tab Content */}
              {activeTab === "filter" && (
                <div className="mt-6 space-y-2">
                  <p className="text-xs text-muted-foreground">Pre-tuned apparel color presets:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {PRESET_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => handleApplyPreset(f)}
                        className="rounded-lg border p-2.5 text-left text-xs font-semibold hover:border-primary hover:bg-secondary transition"
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t mt-4 text-[11px] text-muted-foreground flex items-center justify-between">
              <span>High-res JPEG (92% quality)</span>
              <span className="font-mono">Ready</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
