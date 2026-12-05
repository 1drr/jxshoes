"use client";

import { useState, useRef, type DragEvent, type ChangeEvent } from "react";
import { UploadCloud, Loader2, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface DragDropUploadProps {
  onFilesSelected: (files: File[]) => Promise<void> | void;
  isUploading?: boolean;
  multiple?: boolean;
  accept?: string;
  /** Allow short video files (hero media) in addition to images — bumps the default size cap. */
  allowVideo?: boolean;
  maxSizeMB?: number;
  label?: string;
  sublabel?: string;
  className?: string;
  compact?: boolean;
}

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/jpg";
const VIDEO_ACCEPT = ",image/gif,video/mp4,video/webm,video/quicktime";

export function DragDropUpload({
  onFilesSelected,
  isUploading = false,
  multiple = true,
  accept,
  allowVideo = false,
  maxSizeMB,
  label = "Drag & drop photos here, or browse files",
  sublabel,
  className = "",
  compact = false,
}: DragDropUploadProps) {
  const effectiveMaxMB = maxSizeMB ?? (allowVideo ? 20 : 10);
  const effectiveAccept =
    accept ?? (allowVideo ? `${IMAGE_ACCEPT}${VIDEO_ACCEPT}` : IMAGE_ACCEPT);
  const effectiveSublabel =
    sublabel ??
    (allowVideo
      ? `ছবি JPG/PNG/WebP (max ${Math.min(effectiveMaxMB, 10)}MB) · ভিডিও MP4/WebM/MOV (max ${effectiveMaxMB}MB)`
      : `Supports JPG, PNG, WebP up to ${effectiveMaxMB}MB per file`);

  const [isDragOver, setIsDragOver] = useState(false);
  const dragCounter = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = (fileList: FileList | File[]) => {
    const rawFiles = Array.from(fileList);
    const validFiles: File[] = [];

    for (const file of rawFiles) {
      const isImage = file.type.startsWith("image/");
      const isVideo = file.type.startsWith("video/");
      if (!isImage && !(allowVideo && isVideo)) {
        toast.error(`"${file.name}" is not a valid ${allowVideo ? "image or video" : "image"} file.`);
        continue;
      }
      if (file.size > effectiveMaxMB * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds ${effectiveMaxMB}MB file size limit.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragOver(true);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setIsDragOver(false);

    if (isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset input value so re-selecting same file works
      e.target.value = "";
    }
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !isUploading && fileInputRef.current?.click()}
      className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-all duration-200 select-none ${
        compact ? "p-4 gap-2 text-center" : "p-7 gap-3 text-center"
      } ${
        isDragOver
          ? "border-primary bg-secondary/80 scale-[1.01] shadow-md ring-4 ring-primary/10"
          : "border-border hover:border-primary/60 bg-card hover:bg-muted/30"
      } ${isUploading ? "pointer-events-none opacity-80" : ""} ${className}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={effectiveAccept}
        multiple={multiple}
        className="hidden"
        onChange={handleInputChange}
        disabled={isUploading}
      />

      <div
        className={`flex items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 ${
          isDragOver
            ? "bg-primary text-primary-foreground shadow-sm"
            : "bg-primary/10 text-primary"
        } ${compact ? "size-10" : "size-14"}`}
      >
        {isUploading ? (
          <Loader2 className={`animate-spin ${compact ? "size-5" : "size-7"}`} />
        ) : isDragOver ? (
          <UploadCloud className={`animate-bounce ${compact ? "size-5" : "size-7"}`} />
        ) : (
          <UploadCloud className={compact ? "size-5" : "size-7"} strokeWidth={1.5} />
        )}
      </div>

      <div className="space-y-1">
        <p className="text-sm font-bold text-foreground">
          {isUploading
            ? "Uploading media to cloud storage…"
            : isDragOver
            ? "Release cursor to upload now"
            : allowVideo && label === "Drag & drop photos here, or browse files"
            ? "Drag & drop media here, or browse files"
            : label}
        </p>
        <p className="text-xs text-muted-foreground">{effectiveSublabel}</p>
      </div>

      {!isUploading && (
        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            variant="default"
            className="text-xs font-semibold uppercase tracking-wider h-8 px-4 text-primary-foreground shadow-xs pointer-events-auto"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            <ImageIcon className="mr-1.5 size-3.5" /> ম্যানুয়ালি ফাইল সিলেক্ট করুন
          </Button>
          <span className="text-[11px] text-muted-foreground font-medium">অথবা এখানে ড্র্যাগ করে ড্রপ করুন</span>
        </div>
      )}

      {isDragOver && (
        <div className="absolute inset-0 rounded-xl bg-primary/5 border-2 border-primary pointer-events-none flex items-center justify-center">
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-lg tracking-wide uppercase">
            Drop Photos Here
          </span>
        </div>
      )}
    </div>
  );
}
