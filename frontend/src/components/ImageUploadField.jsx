import React, { useState } from 'react';
import { api } from '../api/client';
import { Camera, X, Loader2 } from 'lucide-react';

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ImageUploadField({
  label,
  value,
  onChange,
  required = false,
  compact = false,
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only JPG, PNG, or WEBP images are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('Image must be 3 MB or smaller.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const res = await api.uploads.uploadImage(file);
      onChange(res.url);
    } catch (err) {
      setError(err.detail || 'Failed to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-bold text-ink tracking-wide">
          {label} {required && <span className="text-danger">*</span>}
        </label>
      )}

      {value ? (
        <div className="relative inline-block">
          <img
            src={value}
            alt={label || 'Uploaded proof'}
            loading="lazy"
            className={`${compact ? 'h-24 w-36' : 'h-36 w-56'} rounded-2xl object-cover border border-line`}
          />
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Remove uploaded image"
            title="Remove image"
            className="absolute -top-2 -right-2 inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-full bg-danger p-1.5 text-white shadow hover:bg-danger/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-paper px-4 py-3 text-xs font-semibold text-ink-soft hover:border-forest hover:bg-mint/30 hover:text-ink transition focus-within:ring-2 focus-within:ring-forest">
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-forest" aria-hidden="true" />
              <span>Uploading photo...</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>Upload Photo (JPG/PNG/WEBP, max 3 MB)</span>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      )}

      {error && <p className="text-xs text-danger font-medium">{error}</p>}
    </div>
  );
}
