export type ImageUploadPurpose =
  | 'event_banner'
  | 'event_gallery'
  | 'event_poster'
  | 'event_thumbnail'
  | 'zone_image'
  | 'organizer_profile'
  | 'team_member_avatar'
  | 'custom';

export interface AspectRatioOption {
  id: string;
  label: string;
  /** Numeric width/height ratio; null resolves dynamically from natural image dimensions ("Original"). */
  ratio: number | null;
}

export interface ImageCropConfig {
  purpose: ImageUploadPurpose;
  title: string;
  description: string;
  defaultAspectId: string;
  aspectOptions: AspectRatioOption[];
  maxFileSizeBytes: number;
  acceptedMimeTypes: string[];
  cropShape: 'rect' | 'round';
  maxOutputWidth: number;
  maxOutputHeight: number;
  quality: number;
}

export const DEFAULT_ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const MB = 1024 * 1024;

export const IMAGE_CROP_PRESETS: Record<ImageUploadPurpose, ImageCropConfig> = {
  event_banner: {
    purpose: 'event_banner',
    title: 'Crop Event Banner',
    description: 'Adjust the 16:9 hero banner frame for event listings and detail headers.',
    defaultAspectId: '16:9',
    aspectOptions: [
      { id: '16:9', label: '16:9 Banner', ratio: 16 / 9 },
      { id: '4:3', label: '4:3 Wide', ratio: 4 / 3 },
      { id: 'original', label: 'Original', ratio: null },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1920,
    maxOutputHeight: 1080,
    quality: 0.92,
  },
  event_gallery: {
    purpose: 'event_gallery',
    title: 'Crop Event Gallery Image',
    description: 'Frame the landscape image used across event galleries and carousel strips.',
    defaultAspectId: '16:9',
    aspectOptions: [
      { id: '16:9', label: '16:9 Landscape', ratio: 16 / 9 },
      { id: '4:3', label: '4:3 Classic', ratio: 4 / 3 },
      { id: '1:1', label: '1:1 Square', ratio: 1 },
      { id: 'original', label: 'Original', ratio: null },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1920,
    maxOutputHeight: 1080,
    quality: 0.92,
  },
  event_poster: {
    purpose: 'event_poster',
    title: 'Crop Event Main Poster',
    description: 'Frame the primary vertical event poster shown on discovery cards and ticket passes.',
    defaultAspectId: '4:5',
    aspectOptions: [
      { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
      { id: '1:1', label: '1:1 Square', ratio: 1 },
      { id: '16:9', label: '16:9 Landscape', ratio: 16 / 9 },
      { id: 'original', label: 'Original', ratio: null },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1440,
    maxOutputHeight: 1800,
    quality: 0.92,
  },
  event_thumbnail: {
    purpose: 'event_thumbnail',
    title: 'Crop Event Thumbnail',
    description: 'Center the square thumbnail used in compact event tables and search results.',
    defaultAspectId: '1:1',
    aspectOptions: [
      { id: '1:1', label: '1:1 Square', ratio: 1 },
      { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
      { id: '16:9', label: '16:9 Landscape', ratio: 16 / 9 },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1080,
    maxOutputHeight: 1080,
    quality: 0.92,
  },
  zone_image: {
    purpose: 'zone_image',
    title: 'Crop Zone Map / Banner',
    description: 'Frame the zone banner or seating layout preview before attaching it to this zone.',
    defaultAspectId: '16:9',
    aspectOptions: [
      { id: '16:9', label: '16:9 Zone Banner', ratio: 16 / 9 },
      { id: '4:3', label: '4:3 Floor Map', ratio: 4 / 3 },
      { id: '1:1', label: '1:1 Square', ratio: 1 },
      { id: 'original', label: 'Original', ratio: null },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1600,
    maxOutputHeight: 900,
    quality: 0.92,
  },
  organizer_profile: {
    purpose: 'organizer_profile',
    title: 'Crop Organization Logo',
    description: 'Center your square organization brand mark or workspace profile image.',
    defaultAspectId: '1:1',
    aspectOptions: [
      { id: '1:1', label: '1:1 Square Logo', ratio: 1 },
      { id: '16:9', label: '16:9 Wordmark', ratio: 16 / 9 },
      { id: 'original', label: 'Original', ratio: null },
    ],
    maxFileSizeBytes: 8 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1024,
    maxOutputHeight: 1024,
    quality: 0.92,
  },
  team_member_avatar: {
    purpose: 'team_member_avatar',
    title: 'Crop Profile Avatar',
    description: 'Frame a 1:1 square avatar centered within circular team profile badges.',
    defaultAspectId: '1:1',
    aspectOptions: [
      { id: '1:1', label: '1:1 Avatar', ratio: 1 },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'round',
    maxOutputWidth: 800,
    maxOutputHeight: 800,
    quality: 0.92,
  },
  custom: {
    purpose: 'custom',
    title: 'Crop Image',
    description: 'Adjust framing, zoom, rotation, and aspect ratio before uploading.',
    defaultAspectId: 'original',
    aspectOptions: [
      { id: 'original', label: 'Original', ratio: null },
      { id: '16:9', label: '16:9', ratio: 16 / 9 },
      { id: '4:5', label: '4:5', ratio: 4 / 5 },
      { id: '4:3', label: '4:3', ratio: 4 / 3 },
      { id: '1:1', label: '1:1', ratio: 1 },
    ],
    maxFileSizeBytes: 5 * MB,
    acceptedMimeTypes: DEFAULT_ALLOWED_IMAGE_TYPES,
    cropShape: 'rect',
    maxOutputWidth: 1920,
    maxOutputHeight: 1920,
    quality: 0.92,
  },
};

export function resolveCropConfig(
  purpose: ImageUploadPurpose,
  overrides?: Partial<Omit<ImageCropConfig, 'purpose'>>
): ImageCropConfig {
  const base = IMAGE_CROP_PRESETS[purpose] ?? IMAGE_CROP_PRESETS.custom;
  return {
    ...base,
    ...overrides,
    aspectOptions: overrides?.aspectOptions?.length ? overrides.aspectOptions : base.aspectOptions,
    acceptedMimeTypes: overrides?.acceptedMimeTypes?.length
      ? overrides.acceptedMimeTypes
      : base.acceptedMimeTypes,
  };
}
