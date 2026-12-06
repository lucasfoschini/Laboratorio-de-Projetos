"use client";

import { useRef, useState, useId } from "react";
import { getErrorMessage } from "@/lib/api/errors";
import { UserImg, isHttpUrl } from "@/components/ui";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadImage } from "@/lib/api/axios";

interface ImageUploadProps {
  value?:       string;
  onChange:     (url: string) => void;
  label?:       string;
  hint?:        string;
  /** Mantido por compatibilidade; o visual usa sempre cantos de 4px. */
  shape?:       "square" | "circle";
  previewSize?: number; // px
  accept?:      string;
  className?:   string;
}

export function ImageUpload({
  value,
  onChange,
  label,
  hint,
  previewSize = 80,
  accept      = "image/*",
  className,
}: ImageUploadProps) {
  const inputRef            = useRef<HTMLInputElement>(null);
  const urlId               = useId();
  const [uploading, setUploading] = useState(false);
  const [dragging,  setDragging]  = useState(false);
  const [error,     setError]     = useState("");

  const urlInvalid = !!value && !isHttpUrl(value);

  const handleFile = async (file: File) => {
    if (!file) return;

    // Limite 10 MB
    if (file.size > 10 * 1024 * 1024) {
      setError("Arquivo muito grande. Máximo 10 MB.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      onChange(await uploadImage(file));
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar a imagem. Use JPG, PNG, WEBP ou GIF de até 10 MB e tente novamente."));
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={urlId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}

      <div className="flex items-start gap-4">
        {/* Preview */}
        <div
          className="flex-shrink-0 overflow-hidden rounded-lg bg-ink/[0.03] border border-dashed border-line-strong flex items-center justify-center"
          style={{ width: previewSize, height: previewSize }}
        >
          <UserImg
            src={value}
            alt="Pré-visualização da imagem"
            size={previewSize}
            className="object-cover w-full h-full"
            fallback={<ImageIcon size={previewSize * 0.35} className="text-muted" aria-hidden="true" />}
          />
        </div>

        {/* Upload area */}
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            disabled={uploading}
            className={cn(
              "w-full min-h-11 rounded-lg border border-dashed px-4 py-2 text-center text-sm transition-colors",
              dragging || uploading
                ? "border-signal bg-signal-soft text-ink"
                : "border-line-strong bg-ink/[0.03] text-muted hover:text-ink hover:bg-ink/[0.06]",
            )}
          >
            {uploading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                Enviando...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Upload size={16} />
                Clique ou arraste uma imagem
              </span>
            )}
          </button>

          {/* URL manual como fallback */}
          <input
            id={urlId}
            type="url"
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ou cole uma URL..."
            aria-label={label ? undefined : "URL da imagem"}
            aria-invalid={urlInvalid || undefined}
            className="mt-2 w-full h-11 sm:h-10 rounded border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint outline-none transition-all hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25"
          />

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="mt-1 min-h-11 sm:min-h-8 inline-flex items-center gap-1 text-sm text-bad hover:underline"
            >
              <X size={14} /> Remover imagem
            </button>
          )}
        </div>
      </div>

      {urlInvalid && <p role="alert" className="text-xs text-bad">Informe uma URL de imagem válida, começando com http:// ou https://.</p>}
      {error && <p role="alert" className="text-xs text-bad">{error}</p>}
      {hint  && !error && !urlInvalid &&<p className="text-xs text-muted">{hint}</p>}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleChange}
      />
    </div>
  );
}
