import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crop, ImagePlus, Trash2, Upload } from 'lucide-react';
import {
  type ImageCropConfig,
  type ImageUploadPurpose,
  resolveCropConfig,
} from '../../constants/imageCropPresets';
import {
  generateCroppedImageFile,
  revokeObjectUrlSafely,
  validateImageFile,
} from '../../utils/imageCropProcessor';
import { Button } from './Button';
import { FormField } from './FormField';
import {
  type CroppedConfirmPayload,
  ImageCropperDialog,
} from './ImageCropperDialog';

export interface ImageUploadFieldProps {
  id: string;
  label: string;
  purpose: ImageUploadPurpose;
  cropOverrides?: Partial<Omit<ImageCropConfig, 'purpose'>>;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
  error?: string;
  existingImageUrl?: string;
  stagedFile: File | null;
  cropImageFn?: typeof generateCroppedImageFile;
  onFileChange: (file: File | null, meta?: { previewUrl: string; aspectLabel: string }) => void;
}

export function ImageUploadField({
  id,
  label,
  purpose,
  cropOverrides,
  required,
  disabled,
  hint,
  error,
  existingImageUrl,
  stagedFile,
  cropImageFn,
  onFileChange,
}: ImageUploadFieldProps) {
  const cropConfig = useMemo(
    () => resolveCropConfig(purpose, cropOverrides),
    [purpose, cropOverrides]
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localError, setLocalError] = useState('');

  // Stores untouched original selected source while user re-crops in this session
  const [sourceForRecrop, setSourceForRecrop] = useState<{ file: File; url: string } | null>(null);
  const [stagedPreviewUrl, setStagedPreviewUrl] = useState('');
  const [stagedMetaLabel, setStagedMetaLabel] = useState('');

  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingSource, setPendingSource] = useState<{ file: File; url: string } | null>(null);

  const stagedUrlRef = useRef(stagedPreviewUrl);
  const recropUrlRef = useRef(sourceForRecrop?.url ?? '');
  const pendingUrlRef = useRef(pendingSource?.url ?? '');

  useEffect(() => {
    stagedUrlRef.current = stagedPreviewUrl;
  }, [stagedPreviewUrl]);
  useEffect(() => {
    recropUrlRef.current = sourceForRecrop?.url ?? '';
  }, [sourceForRecrop]);
  useEffect(() => {
    pendingUrlRef.current = pendingSource?.url ?? '';
  }, [pendingSource]);

  useEffect(() => {
    return () => {
      revokeObjectUrlSafely(stagedUrlRef.current);
      revokeObjectUrlSafely(recropUrlRef.current);
      revokeObjectUrlSafely(pendingUrlRef.current);
    };
  }, []);

  function resetNativeInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    resetNativeInput();
    if (!file || disabled) return;

    const validation = validateImageFile(file, cropConfig);
    if (!validation.valid) {
      setLocalError(validation.error ?? 'Invalid image file.');
      return;
    }

    setLocalError('');
    const sourceUrl = URL.createObjectURL(file);
    setPendingSource((prev) => {
      if (prev?.url && prev.url !== recropUrlRef.current) {
        revokeObjectUrlSafely(prev.url);
      }
      return { file, url: sourceUrl };
    });
    setCropperOpen(true);
  }

  function handleCropCancel() {
    setCropperOpen(false);
    setPendingSource((prev) => {
      if (prev?.url && prev.url !== recropUrlRef.current) {
        revokeObjectUrlSafely(prev.url);
      }
      return null;
    });
  }

  function handleCropConfirm(result: CroppedConfirmPayload) {
    setCropperOpen(false);
    setLocalError('');

    if (pendingSource) {
      setSourceForRecrop((prev) => {
        if (prev?.url && prev.url !== pendingSource.url) {
          revokeObjectUrlSafely(prev.url);
        }
        return pendingSource;
      });
      setPendingSource(null);
    }

    setStagedPreviewUrl((prev) => {
      revokeObjectUrlSafely(prev);
      return result.previewUrl;
    });
    setStagedMetaLabel(
      `${result.aspectLabel} · ${result.width}×${result.height}px`
    );

    onFileChange(result.file, {
      previewUrl: result.previewUrl,
      aspectLabel: result.aspectLabel,
    });
  }

  function handleOpenRecrop() {
    if (!sourceForRecrop || disabled) return;
    setPendingSource(sourceForRecrop);
    setCropperOpen(true);
  }

  function handleClearStaged() {
    revokeObjectUrlSafely(stagedPreviewUrl);
    setStagedPreviewUrl('');
    setStagedMetaLabel('');
    if (sourceForRecrop?.url) {
      revokeObjectUrlSafely(sourceForRecrop.url);
    }
    setSourceForRecrop(null);
    setLocalError('');
    resetNativeInput();
    onFileChange(null);
  }

  const activePreviewUrl = stagedFile ? stagedPreviewUrl : existingImageUrl ?? '';
  const thumbAspect = cropConfig.aspectOptions[0]?.ratio;
  const thumbWidth = thumbAspect && thumbAspect > 1.2 ? 128 : 76;
  const thumbHeight =
    thumbAspect && thumbAspect > 0 ? Math.round(thumbWidth / thumbAspect) : 76;

  return (
    <FormField id={id} label={label} required={required} error={error || localError || undefined} hint={hint}>
      <div className={`tw-upload-card ${disabled ? 'is-disabled' : ''}`}>
        <div
          className="tw-upload-thumb"
          style={{
            width: thumbWidth,
            height: thumbHeight,
            borderRadius: cropConfig.cropShape === 'round' ? '999px' : 'var(--radius-sm)',
          }}
        >
          {activePreviewUrl ? (
            <img src={activePreviewUrl} alt={`${label} preview`} />
          ) : (
            <ImagePlus size={22} strokeWidth={1.5} style={{ color: 'var(--text-tertiary)' }} aria-hidden="true" />
          )}
        </div>

        <div className="tw-upload-meta">
          <input
            ref={fileInputRef}
            id={id}
            type="file"
            disabled={disabled}
            accept={cropConfig.acceptedMimeTypes.join(',')}
            onChange={handleInputChange}
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              opacity: 0,
              pointerEvents: 'none',
            }}
          />

          <div className="tw-upload-actions">
            <Button
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{activePreviewUrl ? 'Replace & Crop' : 'Select & Crop Image'}</span>
            </Button>

            {stagedFile && sourceForRecrop && (
              <Button size="sm" variant="tertiary" disabled={disabled} onClick={handleOpenRecrop}>
                <Crop size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Re-crop</span>
              </Button>
            )}

            {stagedFile && (
              <Button size="sm" variant="destructive-outline" disabled={disabled} onClick={handleClearStaged}>
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Remove</span>
              </Button>
            )}
          </div>

          <div className="type-caption" style={{ color: 'var(--text-secondary)' }}>
            {stagedFile
              ? `${stagedFile.name} (${stagedMetaLabel || 'Cropped ready to upload'})`
              : existingImageUrl
                ? 'Saved image active. Select a new image to crop and replace.'
                : `JPG, PNG, WebP · Opens crop popup (${cropConfig.aspectOptions[0]?.label ?? 'Original'})`}
          </div>
        </div>
      </div>

      <ImageCropperDialog
        open={cropperOpen}
        imageSrc={pendingSource?.url ?? ''}
        sourceFile={pendingSource?.file ?? null}
        config={cropConfig}
        cropImageFn={cropImageFn}
        onCancel={handleCropCancel}
        onConfirm={handleCropConfirm}
      />
    </FormField>
  );
}
