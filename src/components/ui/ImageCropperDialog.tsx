import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import Cropper, { type Area, type MediaSize, type Point } from 'react-easy-crop';
import {
  Check,
  Eye,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type AspectRatioOption,
  type ImageCropConfig,
} from '../../constants/imageCropPresets';
import {
  generateCroppedImageFile,
  revokeObjectUrlSafely,
} from '../../utils/imageCropProcessor';
import { MotionModalContent } from '../motion';
import { Button } from './Button';

export interface CroppedConfirmPayload {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  mimeType: string;
  aspectId: string;
  aspectLabel: string;
}

export interface ImageCropperDialogProps {
  open: boolean;
  imageSrc: string;
  sourceFile: File | null;
  config: ImageCropConfig;
  cropImageFn?: typeof generateCroppedImageFile;
  onCancel: () => void;
  onConfirm: (result: CroppedConfirmPayload) => void;
}

function clampZoom(val: number): number {
  return Math.min(3, Math.max(1, Math.round(val * 100) / 100));
}

function buildFallbackPixelCrop(
  media: { naturalWidth: number; naturalHeight: number } | null,
  aspect: number
): Area {
  const nw = media?.naturalWidth || 1200;
  const nh = media?.naturalHeight || 900;
  const imageRatio = nw / nh;
  if (imageRatio > aspect) {
    const height = nh;
    const width = Math.round(height * aspect);
    return { x: Math.round((nw - width) / 2), y: 0, width, height };
  }
  const width = nw;
  const height = Math.round(width / aspect);
  return { x: 0, y: Math.round((nh - height) / 2), width, height };
}

export function ImageCropperDialog({
  open,
  imageSrc,
  sourceFile,
  config,
  cropImageFn = generateCroppedImageFile,
  onCancel,
  onConfirm,
}: ImageCropperDialogProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [selectedAspectId, setSelectedAspectId] = useState<string>(config.defaultAspectId);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [mediaSize, setMediaSize] = useState<{ naturalWidth: number; naturalHeight: number } | null>(null);

  const [previewMode, setPreviewMode] = useState(false);
  const [previewResult, setPreviewResult] = useState<{
    url: string;
    width: number;
    height: number;
    sizeBytes: number;
  } | null>(null);

  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const clearPreviewResult = useCallback(() => {
    setPreviewResult((prev) => {
      if (prev?.url) revokeObjectUrlSafely(prev.url);
      return null;
    });
  }, []);

  const resetTransformState = useCallback(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setSelectedAspectId(config.defaultAspectId);
    setCroppedAreaPixels(null);
    setErrorMsg('');
    setPreviewMode(false);
    clearPreviewResult();
  }, [config.defaultAspectId, clearPreviewResult]);

  useEffect(() => {
    if (open) {
      resetTransformState();
    } else {
      clearPreviewResult();
      setMediaSize(null);
    }
  }, [open, imageSrc, resetTransformState, clearPreviewResult]);

  useEffect(() => {
    return () => {
      clearPreviewResult();
    };
  }, [clearPreviewResult]);

  const activeAspectOption: AspectRatioOption = useMemo(() => {
    return (
      config.aspectOptions.find((o) => o.id === selectedAspectId) ??
      config.aspectOptions[0] ?? { id: 'original', label: 'Original', ratio: null }
    );
  }, [config.aspectOptions, selectedAspectId]);

  const effectiveAspectRatio = useMemo(() => {
    if (activeAspectOption.ratio && activeAspectOption.ratio > 0) {
      return activeAspectOption.ratio;
    }
    if (mediaSize && mediaSize.naturalWidth > 0 && mediaSize.naturalHeight > 0) {
      return mediaSize.naturalWidth / mediaSize.naturalHeight;
    }
    return 1;
  }, [activeAspectOption.ratio, mediaSize]);

  const handleMediaLoaded = useCallback((size: MediaSize) => {
    setMediaSize({ naturalWidth: size.naturalWidth, naturalHeight: size.naturalHeight });
  }, []);

  const handleCropComplete = useCallback((_croppedArea: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  async function resolvePixelArea(): Promise<Area> {
    if (croppedAreaPixels && croppedAreaPixels.width > 0 && croppedAreaPixels.height > 0) {
      return croppedAreaPixels;
    }
    return buildFallbackPixelCrop(mediaSize, effectiveAspectRatio);
  }

  async function handleTogglePreview() {
    if (!sourceFile || !imageSrc || processing) return;
    if (previewMode) {
      setPreviewMode(false);
      clearPreviewResult();
      return;
    }

    setProcessing(true);
    setErrorMsg('');
    try {
      const area = await resolvePixelArea();
      const output = await cropImageFn({
        imageSrc,
        pixelCrop: area,
        rotation,
        sourceFile,
        config,
      });
      setPreviewResult({
        url: output.previewUrl,
        width: output.width,
        height: output.height,
        sizeBytes: output.file.size,
      });
      setPreviewMode(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to preview cropped image.');
    } finally {
      setProcessing(false);
    }
  }

  async function handleConfirmCrop() {
    if (!sourceFile || !imageSrc || processing) return;
    setProcessing(true);
    setErrorMsg('');
    try {
      const area = await resolvePixelArea();
      const output = await cropImageFn({
        imageSrc,
        pixelCrop: area,
        rotation,
        sourceFile,
        config,
      });
      clearPreviewResult();
      setPreviewMode(false);
      onConfirm({
        ...output,
        aspectId: activeAspectOption.id,
        aspectLabel: activeAspectOption.label,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to crop image. Please try again.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !processing) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="overlay-backdrop" />
        <Dialog.Popup
          className="modal-panel surface-raised tw-cropper-dialog"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 62,
          }}
        >
          <MotionModalContent style={{ display: 'flex', flexDirection: 'column', maxHeight: '92dvh', overflow: 'hidden' }}>
            <div className="modal-panel-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
              <div>
                <Dialog.Title className="type-title">{config.title}</Dialog.Title>
                <Dialog.Description className="type-footnote" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                  {config.description}
                </Dialog.Description>
              </div>
              <Button
                iconOnly
                variant="tertiary"
                aria-label="Close crop dialog"
                tooltip="Close"
                disabled={processing}
                onClick={onCancel}
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </div>

            <div className="modal-panel-body">
              {errorMsg && (
                <div role="alert" className="auth-alert is-error">
                  <span className="type-footnote">{errorMsg}</span>
                </div>
              )}

              {previewMode && previewResult ? (
                <div className="tw-cropper-preview-stage" aria-label="Cropped result preview">
                  <img
                    src={previewResult.url}
                    alt="Cropped result preview"
                    className={`tw-cropper-preview-img ${config.cropShape === 'round' ? 'is-round' : ''}`}
                  />
                  <div className="type-caption" style={{ color: 'var(--text-secondary)' }}>
                    {activeAspectOption.label} · {previewResult.width} × {previewResult.height}px ·{' '}
                    {Math.max(1, Math.round(previewResult.sizeBytes / 1024))} KB
                  </div>
                </div>
              ) : (
                <div className="tw-cropper-stage" aria-label="Interactive image cropper">
                  {imageSrc && (
                    <Cropper
                      image={imageSrc}
                      crop={crop}
                      zoom={zoom}
                      rotation={rotation}
                      aspect={effectiveAspectRatio}
                      cropShape={config.cropShape}
                      minZoom={1}
                      maxZoom={3}
                      zoomSpeed={0.15}
                      showGrid
                      onCropChange={setCrop}
                      onZoomChange={(nextZ) => setZoom(clampZoom(nextZ))}
                      onRotationChange={setRotation}
                      onCropComplete={handleCropComplete}
                      onMediaLoaded={handleMediaLoaded}
                    />
                  )}
                </div>
              )}

              <div className="tw-cropper-controls">
                <div className="tw-cropper-aspect-row" role="group" aria-label="Aspect ratio presets">
                  <span className="type-caption" style={{ color: 'var(--text-secondary)', fontWeight: 600, marginRight: 4 }}>
                    Aspect ratio:
                  </span>
                  {config.aspectOptions.map((opt) => {
                    const isActive = opt.id === activeAspectOption.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isActive}
                        disabled={processing || previewMode}
                        className={`tw-cropper-aspect-btn ${isActive ? 'is-active' : ''}`}
                        onClick={() => setSelectedAspectId(opt.id)}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="tw-cropper-toolbar-row">
                  <div className="tw-cropper-zoom-group">
                    <Button
                      iconOnly
                      size="sm"
                      variant="secondary"
                      aria-label="Zoom out"
                      disabled={processing || previewMode || zoom <= 1}
                      onClick={() => setZoom((z) => clampZoom(z - 0.15))}
                    >
                      <ZoomOut size={14} strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                    <input
                      type="range"
                      aria-label="Zoom level"
                      className="tw-cropper-range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={zoom}
                      disabled={processing || previewMode}
                      onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
                    />
                    <Button
                      iconOnly
                      size="sm"
                      variant="secondary"
                      aria-label="Zoom in"
                      disabled={processing || previewMode || zoom >= 3}
                      onClick={() => setZoom((z) => clampZoom(z + 0.15))}
                    >
                      <ZoomIn size={14} strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                    <span className="type-caption tabular" style={{ minWidth: 42, textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {zoom.toFixed(2)}x
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label="Rotate 90 degrees left"
                      disabled={processing || previewMode}
                      onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                    >
                      <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>-90°</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label="Rotate 90 degrees right"
                      disabled={processing || previewMode}
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                    >
                      <RotateCw size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>+90°</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="tertiary"
                      disabled={processing}
                      onClick={() => void handleTogglePreview()}
                    >
                      {previewMode ? (
                        <>
                          <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />
                          <span>Edit Crop</span>
                        </>
                      ) : (
                        <>
                          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                          <span>Preview Result</span>
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="tertiary"
                      disabled={processing}
                      onClick={resetTransformState}
                    >
                      <RefreshCw size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>Reset</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-panel-footer">
              <Button variant="tertiary" disabled={processing} onClick={onCancel}>
                <span>Cancel</span>
              </Button>
              <Button variant="primary" loading={processing} disabled={!sourceFile} onClick={() => void handleConfirmCrop()}>
                <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Confirm Crop</span>
              </Button>
            </div>
          </MotionModalContent>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
