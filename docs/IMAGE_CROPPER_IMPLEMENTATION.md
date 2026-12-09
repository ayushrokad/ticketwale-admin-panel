# Ticketwale — Global Image Upload & Cropper Implementation

## 1. Architecture & Component System

All image upload fields in Ticketwale share a centralized, reusable image validation, cropping, preview, and high-quality canvas output pipeline:

| Module | Path | Responsibility |
| --- | --- | --- |
| Aspect Ratio & Output Presets | `src/constants/imageCropPresets.ts` | Centralized per-purpose aspect ratio presets, MIME allowlists, size limits, and bounding output dimensions (`IMAGE_CROP_PRESETS`, `resolveCropConfig`) |
| Client Image Processor | `src/utils/imageCropProcessor.ts` | File type/size validation (`validateImageFile`, `inferImageMimeType`), orientation-safe rotation bounding box calculation, proportional resize (`computeOutputDimensions`), high-quality canvas cropping (`generateCroppedImageFile`), and `blob:` cleanup (`revokeObjectUrlSafely`) |
| Reusable Cropper Modal | `src/components/ui/ImageCropperDialog.tsx` | Accessible Base UI modal + `MotionModalContent` hosting `react-easy-crop` (`^6.2.5`) with zoom, pan/drag, rotation (`-90°` / `+90°`), aspect ratio selector, live `Preview Result` toggle, reset, cancel cleanup, and confirm crop |
| Unified Upload Field | `src/components/ui/ImageUploadField.tsx` | Drop/select trigger, upfront validation, automatic cropper trigger before staging, non-destructive `Re-crop` against untouched original file, `Remove` (`destructive-outline`), saved preview fallback, and lifecycle URL cleanup |

Styling tokens and responsive rules live in `src/styles/app.css` (`.tw-cropper-dialog`, `.tw-cropper-stage`, `.tw-cropper-controls`, `.tw-cropper-aspect-btn`, `.tw-upload-card`), inheriting Ticketwale's Google Sans Flex typography, neutral surfaces, border radii, focus rings, and Ticketwale lime accent.

---

## 2. Supported Purposes & Aspect Ratio Presets

| Purpose Key (`ImageUploadPurpose`) | Default Ratio | Selectable Ratios | Max Size | Max Output | Crop Shape |
| --- | --- | --- | --- | --- | --- |
| `event_banner` | `16:9` Banner | `16:9`, `4:3`, `Original` | `5 MB` | `1920 × 1080` | `rect` |
| `event_gallery` | `16:9` Landscape | `16:9`, `4:3`, `1:1`, `Original` | `5 MB` | `1920 × 1080` | `rect` |
| `event_poster` | `4:5` Portrait | `4:5`, `1:1`, `16:9`, `Original` | `5 MB` | `1440 × 1800` | `rect` |
| `event_thumbnail` | `1:1` Square | `1:1`, `4:5`, `16:9` | `5 MB` | `1080 × 1080` | `rect` |
| `zone_image` | `16:9` Zone Banner | `16:9`, `4:3`, `1:1`, `Original` | `5 MB` | `1600 × 900` | `rect` |
| `organizer_profile` | `1:1` Square Logo | `1:1`, `16:9`, `Original` | `8 MB` | `1024 × 1024` | `rect` |
| `team_member_avatar` | `1:1` Avatar | `1:1` | `5 MB` | `800 × 800` | `round` guide |
| `custom` | `Original` | `Original`, `16:9`, `4:5`, `4:3`, `1:1` | `5 MB` | `1920 × 1920` | `rect` |

Callers can pass `cropOverrides` to customize titles, size limits, dimensions, or aspect options for future upload fields without duplicating cropper code.

---

## 3. Application Upload Integration Points

Audited every route across **Super Admin**, **Organizer**, **Admin**, **Sub Admin**, and **Gate Staff**:

### Active Upload Integrations
1. **Organizer Event Create / Edit** (`src/features/organizer/events/CreateEditEventPage.tsx`)
   - `#ev-gallery` (`event_gallery`, default `16:9`, max `5 MB`) -> uploads cropped output via `uploadEventImage()` (`POST /upload/file/event`).
   - `#ev-main` (`event_poster`, default `4:5`, max `5 MB`) -> uploads cropped output via `uploadEventImage()` (`POST /upload/file/event`).
2. **Organizer Zone Create / Edit** (`src/features/organizer/zones/CreateEditZonePage.tsx`)
   - `#zone-img` (`zone_image`, default `16:9`, max `5 MB`) -> uploads cropped output via `uploadZoneImage()` (`POST /upload/file/zone`).
3. **Organization Profile Setup** (`src/features/organizer/organization/OrganizationSetupPage.tsx`)
   - `#org-logo` (`organizer_profile`, default `1:1`, max `8 MB`) -> uploads cropped output via `uploadOrganizationLogo()` (`POST /upload/file/Organization`).

### Audited Pages Without Image Upload Inputs
- **Super Admin** (`src/pages/EventsPage.tsx`, `src/pages/OrganizationsPage.tsx`, `src/pages/PlatformTeamPage.tsx`, `src/pages/CustomersPage.tsx`): Currently edit text/metadata fields only; no binary file upload endpoint exists in Super Admin API routes.
- **Organizer Profile & Team Pages** (`src/features/organizer/profile/OrganizerProfilePage.tsx`, `CreateTeamMemberPage.tsx`, `ManageTeamMemberPage.tsx`): Currently manage account passwords and role metadata only; no avatar upload endpoint is defined in the backend API contract (`team_member_avatar` and `organizer_profile` presets are ready whenever backend avatar upload endpoints are introduced).

---

## 4. Validation, Output Processing & Error Handling

1. **Upfront Validation:** Rejects non-JPG/PNG/WebP formats (including GIF and SVG), `0`-byte files, and files exceeding `maxFileSizeBytes` (`5 MB` events/zones; `8 MB` org logo) before opening the cropper dialog or disturbing existing saved imagery.
2. **High-Resolution Non-Destructive Source:** `ImageUploadField` retains the untouched original selected file in memory while staged so clicking **Re-crop** re-crops from original pixels instead of re-compressing an already cropped derivative.
3. **Orientation & Format Preservation:** Applies canvas rotation around full rotated bounding boxes (`computeRotatedBoundingBox`), preserves PNG and WebP alpha transparency (no forced opaque JPEG background fill), avoids upscaling smaller crops (`Math.min(1, ...)`), and uses `0.92` quality encoding for JPEG/WebP. If an edge-case lossless PNG crop exceeds the backend byte ceiling, it falls back safely to high-quality WebP (`0.92` then `0.82`) or raises an explicit validation message instead of failing silently at upload time.
4. **Backend API & Retry Integrity:** Upload services (`eventApi.ts`, `zoneApi.ts`, `organizationApi.ts`) receive the confirmed cropped `File` via the existing `FormData('file', file)` contract. If upload returns an error response, pages display the real server message and preserve the staged cropped file and preview so users can retry without re-cropping.

---

## 5. Known Limitations & Browser Notes

- **Animated GIF / Vector SVG:** Explicitly excluded from upload formats (`JPG`, `PNG`, `WebP` only) per backend storage constraints.
- **Organization Post-Onboarding Lock:** `OrganizationSetupPage` displays saved read-only organization details once an organization exists because `PUT /organizer/update` is not deployed on the API server; logo cropper is active during organization creation.
- **Canvas Unit Tests in JSDOM:** `jsdom` does not implement full native HTML5 2D image decoding (`toBlob`), so full pipeline tests in `src/tests/imageCropper.test.tsx` test pure dimension/rotation/format/validation helpers directly and mock `cropImageFn` / `generateCroppedImageFile` when driving `ImageUploadField` across form submission integration tests.
