import { useRef, useState } from 'react';
import { Camera, UploadCloud, X, MapPin, Loader2 } from 'lucide-react';
import { uploadApi } from '../api/uploadApi';
import Button from './ui/Button';

export default function FileDropzone({
  label = 'Upload footpath photo',
  value, // { previewUrl, file, exifGps, originalSizeKb, compressedSizeKb }
  onChange,
  error,
  required = false,
  hint = 'Supports JPG, PNG, WebP. Compressed automatically before upload.',
}) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);

  async function handleFile(rawFile) {
    if (!rawFile || !rawFile.type.startsWith('image/')) return;
    setProcessing(true);
    try {
      const [exifGps, compressed] = await Promise.all([
        uploadApi.extractExifGps(rawFile),
        uploadApi.compressImage(rawFile),
      ]);
      const previewUrl = await uploadApi.readFileAsDataUrl(compressed);
      onChange?.({
        file: compressed,
        previewUrl,
        exifGps,
        fileName: rawFile.name,
        originalSizeKb: Math.round(rawFile.size / 1024),
        compressedSizeKb: Math.round(compressed.size / 1024),
      });
    } finally {
      setProcessing(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {!value?.previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-brand-500 bg-brand-50/70'
              : error
              ? 'border-red-300 bg-red-50/40'
              : 'border-slate-300 bg-slate-50/70 hover:border-brand-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {processing ? (
            <div className="flex flex-col items-center gap-2 py-4">
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              <p className="text-sm font-medium text-slate-700">
                Compressing image & reading EXIF GPS...
              </p>
            </div>
          ) : (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 mb-3">
                <UploadCloud className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                Drag and drop a photo here, or choose an option below
              </p>
              <p className="mt-1 text-xs text-slate-500">{hint}</p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Take Photo
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  Browse File
                </Button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
          <img
            src={value.previewUrl}
            alt="Uploaded footpath preview"
            className="max-h-72 w-full object-contain bg-slate-950"
          />
          <button
            type="button"
            onClick={() => onChange?.(null)}
            aria-label="Remove photo"
            className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 text-xs text-slate-600 border-t border-slate-200">
            <span className="truncate font-medium text-slate-800">
              {value.fileName || 'Photo attached'} ({value.compressedSizeKb} KB
              {value.originalSizeKb > value.compressedSizeKb
                ? ` · compressed from ${value.originalSizeKb} KB`
                : ''}
              )
            </span>
            {value.exifGps ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                EXIF GPS: {value.exifGps.lat}, {value.exifGps.lng}
              </span>
            ) : (
              <span className="text-slate-400">No EXIF GPS metadata found</span>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
