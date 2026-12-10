import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrganizerRoutes } from '../app/organizer/OrganizerRoutes';
import { ImageCropperDialog } from '../components/ui/ImageCropperDialog';
import { ImageUploadField } from '../components/ui/ImageUploadField';
import {
  IMAGE_CROP_PRESETS,
  resolveCropConfig,
} from '../constants/imageCropPresets';
import * as cropProcessor from '../utils/imageCropProcessor';

function setOrganizerSession() {
  window.sessionStorage.setItem(
    'tw_organizer_session_v1',
    JSON.stringify({
      user: { name: 'Spacebound Live', email: 'organizer@ticketwale.com', role: 'organizer' },
      token: 'jwt-organizer',
      rememberMe: false,
      signedInAt: new Date().toISOString(),
    })
  );
}

describe('Global Image Upload & Cropper System', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    } else {
      vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:mock-${Math.random().toString(36).slice(2, 7)}`);
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
  });

  it('defines purpose-specific aspect ratios, validation rules, and high-quality output settings', () => {
    expect(IMAGE_CROP_PRESETS.event_banner.defaultAspectId).toBe('16:9');
    expect(IMAGE_CROP_PRESETS.event_gallery.defaultAspectId).toBe('16:9');
    expect(IMAGE_CROP_PRESETS.event_poster.defaultAspectId).toBe('4:5');
    expect(IMAGE_CROP_PRESETS.event_thumbnail.defaultAspectId).toBe('1:1');
    expect(IMAGE_CROP_PRESETS.zone_image.defaultAspectId).toBe('16:9');
    expect(IMAGE_CROP_PRESETS.organizer_profile.defaultAspectId).toBe('1:1');
    expect(IMAGE_CROP_PRESETS.team_member_avatar.defaultAspectId).toBe('1:1');
    expect(IMAGE_CROP_PRESETS.team_member_avatar.cropShape).toBe('round');
    expect(IMAGE_CROP_PRESETS.custom.defaultAspectId).toBe('original');

    const customZone = resolveCropConfig('zone_image', {
      title: 'Custom Stage Map',
      maxOutputWidth: 2048,
    });
    expect(customZone.title).toBe('Custom Stage Map');
    expect(customZone.maxOutputWidth).toBe(2048);

    // File validation rejects unsupported formats, empty files, and oversized images
    const gifFile = new File(['gif'], 'anim.gif', { type: 'image/gif' });
    expect(cropProcessor.validateImageFile(gifFile, IMAGE_CROP_PRESETS.event_poster).valid).toBe(false);

    const svgFile = new File(['<svg></svg>'], 'logo.svg', { type: 'image/svg+xml' });
    expect(cropProcessor.validateImageFile(svgFile, IMAGE_CROP_PRESETS.organizer_profile).valid).toBe(false);

    const hugeFile = { name: 'huge.jpg', type: 'image/jpeg', size: 6 * 1024 * 1024 };
    expect(cropProcessor.validateImageFile(hugeFile, IMAGE_CROP_PRESETS.event_gallery).valid).toBe(false);
    expect(cropProcessor.validateImageFile(hugeFile, IMAGE_CROP_PRESETS.organizer_profile).valid).toBe(true);

    // Output sizing preserves small crops without upscaling and scales oversized crops proportionally
    expect(cropProcessor.computeOutputDimensions(800, 600, 1920, 1080)).toEqual({ width: 800, height: 600 });
    expect(cropProcessor.computeOutputDimensions(3840, 2160, 1920, 1080)).toEqual({ width: 1920, height: 1080 });
    expect(cropProcessor.resolveOutputFormat('image/png').mimeType).toBe('image/png');
    expect(cropProcessor.resolveOutputFormat('image/webp').mimeType).toBe('image/webp');
    expect(cropProcessor.resolveOutputFormat('image/jpeg').mimeType).toBe('image/jpeg');

    const rot90 = cropProcessor.computeRotatedBoundingBox(1000, 500, 90);
    expect(Math.round(rot90.width)).toBe(500);
    expect(Math.round(rot90.height)).toBe(1000);
  });

  it('supports zoom, aspect switching, rotation, reset, preview result, cancel cleanup, and re-crop in ImageCropperDialog & ImageUploadField', async () => {
    const rawFile = new File(['raw-png-bytes'], 'brand-logo.png', { type: 'image/png' });
    const mockCropFn = vi.fn(async ({ sourceFile, rotation }: Parameters<typeof cropProcessor.generateCroppedImageFile>[0]) => ({
      file: new File(['cropped-png'], `cropped-r${rotation}-${sourceFile.name}`, { type: 'image/png' }),
      previewUrl: `blob:cropped-r${rotation}`,
      width: 1024,
      height: 1024,
      mimeType: 'image/png',
    }));

    const onFileChange = vi.fn();
    render(
      <ImageUploadField
        id="test-logo"
        label="Organization Logo"
        purpose="organizer_profile"
        existingImageUrl="https://cdn.ticketwale.test/saved-logo.png"
        stagedFile={null}
        cropImageFn={mockCropFn}
        onFileChange={onFileChange}
      />
    );

    // Invalid file triggers validation error without opening cropper dialog
    const fileInput = document.getElementById('test-logo') as HTMLInputElement;
    const badFile = new File(['bad'], 'vector.svg', { type: 'image/svg+xml' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByText(/Unsupported image format/i)).toBeInTheDocument();
    expect(screen.queryByText('Crop Organization Logo')).not.toBeInTheDocument();

    // Valid image opens cropper popup immediately
    fireEvent.change(fileInput, { target: { files: [rawFile] } });
    expect(await screen.findByText('Crop Organization Logo')).toBeInTheDocument();

    // Aspect ratio switch, zoom slider, rotate, and Reset controls
    const wordmarkBtn = screen.getByRole('button', { name: '16:9 Wordmark' });
    fireEvent.click(wordmarkBtn);
    expect(wordmarkBtn).toHaveAttribute('aria-pressed', 'true');

    const zoomSlider = screen.getByLabelText('Zoom level') as HTMLInputElement;
    fireEvent.change(zoomSlider, { target: { value: '1.6' } });
    expect(screen.getByText('1.60x')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Rotate 90 degrees right' }));
    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getByText('1.00x')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1:1 Square Logo' })).toHaveAttribute('aria-pressed', 'true');

    // Preview Result renders cropped preview and returns cleanly
    fireEvent.click(screen.getByRole('button', { name: /Preview Result/i }));
    expect(await screen.findByAltText('Cropped result preview')).toBeInTheDocument();
    expect(screen.getByText(/1024 × 1024px/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Edit Crop/i }));

    // Canceling does not replace existing image and revokes pending object URL
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByText('Crop Organization Logo')).not.toBeInTheDocument();
    });
    expect(onFileChange).not.toHaveBeenCalled();

    // Open again, rotate + confirm crop -> staged cropped output passes through onFileChange
    fireEvent.change(fileInput, { target: { files: [rawFile] } });
    expect(await screen.findByText('Crop Organization Logo')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Rotate 90 degrees right' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Crop/i }));

    await waitFor(() => {
      expect(onFileChange).toHaveBeenCalledTimes(1);
    });
    const confirmedFile = onFileChange.mock.calls[0]?.[0] as File;
    expect(confirmedFile.name).toBe('cropped-r90-brand-logo.png');
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('requires cropping before uploading on Event Create, Zone Create (with retry on failure), and Organization Setup forms', async () => {
    setOrganizerSession();
    vi.spyOn(cropProcessor, 'generateCroppedImageFile').mockImplementation(async ({ sourceFile, config }) => ({
      file: new File(['cropped-bytes'], `cropped-${config.purpose}-${sourceFile.name}`, { type: sourceFile.type }),
      previewUrl: `blob:cropped-${config.purpose}`,
      width: config.maxOutputWidth,
      height: config.maxOutputHeight,
      mimeType: sourceFile.type,
    }));

    const uploadedFileNames: Array<{ endpoint: string; fileName: string }> = [];
    let failZoneUploadOnce = true;

    const uploadTestFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/upload/file/')) {
        const form = init?.body as FormData | undefined;
        const uploaded = form?.get('file') as File | null;
        if (url.includes('/upload/file/zone') && failZoneUploadOnce) {
          failZoneUploadOnce = false;
          return new Response(JSON.stringify({ message: 'Storage gateway timeout' }), { status: 500 });
        }
        uploadedFileNames.push({ endpoint: url, fileName: uploaded?.name ?? '' });
        return new Response(JSON.stringify({ url: `/media/${uploaded?.name ?? 'img.jpg'}` }), { status: 200 });
      }
      if (url.includes('/event/create')) {
        return new Response(JSON.stringify({ data: { id: 'evt-new' } }), { status: 200 });
      }
      if (url.includes('/event/getOne/evt-1')) {
        return new Response(
          JSON.stringify({
            event: { id: 'evt-1', name: 'Sunburn Arena', category: 'Music', status: 'draft', startDate: '2026-12-20', endDate: '2026-12-21', venueName: 'Mumbai' },
          }),
          { status: 200 }
        );
      }
      if (url.includes('/zone/getAll/evt-1')) {
        return new Response(JSON.stringify({ zones: [] }), { status: 200 });
      }
      if (url.includes('/zone/create')) {
        return new Response(JSON.stringify({ data: { id: 'zn-new' } }), { status: 200 });
      }
      if (url.includes('/organizer/getOne')) {
        return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 });
      }
      if (url.includes('/organizer/create')) {
        return new Response(JSON.stringify({ id: 'org-1', name: 'Live Nation IN' }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    };

    // 1. Organization Setup logo crop & upload
    const { unmount: unmountOrg } = render(
      <MemoryRouter initialEntries={['/organizer/organizations/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" fetchImpl={uploadTestFetch} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Create Organization' })).toBeInTheDocument();
    const orgInput = document.getElementById('org-logo') as HTMLInputElement;
    fireEvent.change(orgInput, {
      target: { files: [new File(['raw'], 'org.webp', { type: 'image/webp' })] },
    });
    expect(await screen.findByText('Crop Organization Logo')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Crop/i }));
    await waitFor(() => {
      expect(screen.getByText(/cropped-organizer_profile-org.webp/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Organization Name/i), { target: { value: 'Live Nation IN' } });
    fireEvent.change(screen.getByLabelText(/Indian Mobile Number/i), { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Create Organization/i }));

    await waitFor(() => {
      expect(uploadedFileNames.some((u) => u.fileName === 'cropped-organizer_profile-org.webp')).toBe(true);
    });
    unmountOrg();

    // 2. Event Gallery (16:9) + Main Poster (4:5) crop & upload
    const { unmount: unmountEv } = render(
      <MemoryRouter initialEntries={['/organizer/events/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" fetchImpl={uploadTestFetch} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Create Event' })).toBeInTheDocument();
    const galInput = document.getElementById('ev-gallery') as HTMLInputElement;
    fireEvent.change(galInput, {
      target: { files: [new File(['gal'], 'stage.jpg', { type: 'image/jpeg' })] },
    });
    expect(await screen.findByText('Crop Event Gallery Image')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Crop/i }));

    const posterInput = document.getElementById('ev-main') as HTMLInputElement;
    fireEvent.change(posterInput, {
      target: { files: [new File(['post'], 'poster.jpg', { type: 'image/jpeg' })] },
    });
    expect(await screen.findByText('Crop Event Main Poster')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Crop/i }));

    await waitFor(() => {
      expect(screen.getByText(/cropped-event_gallery-stage.jpg/i)).toBeInTheDocument();
      expect(screen.getByText(/cropped-event_poster-poster.jpg/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Event Name/i), { target: { value: 'Sunburn Finale' } });
    fireEvent.change(screen.getByLabelText(/Event Start/i), { target: { value: '2026-12-20T18:00' } });
    fireEvent.change(screen.getByLabelText(/Event End/i), { target: { value: '2026-12-20T23:00' } });
    fireEvent.change(screen.getByLabelText(/Venue Name/i), { target: { value: 'DY Patil Stadium' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Draft Event/i }));

    await waitFor(() => {
      expect(uploadedFileNames.some((u) => u.fileName === 'cropped-event_gallery-stage.jpg')).toBe(true);
      expect(uploadedFileNames.some((u) => u.fileName === 'cropped-event_poster-poster.jpg')).toBe(true);
    });
    unmountEv();

    // 3. Zone Image crop, failed upload error handling, and clean retry with staged crop
    render(
      <MemoryRouter initialEntries={['/organizer/events/evt-1/zones/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" fetchImpl={uploadTestFetch} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: /Create Zone/i })).toBeInTheDocument();
    const zoneInput = document.getElementById('zone-img') as HTMLInputElement;
    fireEvent.change(zoneInput, {
      target: { files: [new File(['zn'], 'deck.jpg', { type: 'image/jpeg' })] },
    });
    expect(await screen.findByText('Crop Zone Map / Banner')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Crop/i }));

    await waitFor(() => {
      expect(screen.getByText(/cropped-zone_image-deck.jpg/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Zone Name/i), { target: { value: 'VIP Deck' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Zone/i }));

    // Upload fails first -> must show real error and keep cropped file staged for retry
    expect(await screen.findByText(/Zone image upload failed/i)).toBeInTheDocument();
    expect(screen.getByText(/cropped-zone_image-deck.jpg/i)).toBeInTheDocument();

    // Retry submit -> succeeds with same cropped file
    fireEvent.click(screen.getByRole('button', { name: /Create Zone/i }));
    await waitFor(() => {
      expect(uploadedFileNames.some((u) => u.fileName === 'cropped-zone_image-deck.jpg')).toBe(true);
    });
  });

  it('supports direct ImageCropperDialog surface rendering for custom ratios', () => {
    render(
      <ImageCropperDialog
        open
        imageSrc="blob:direct"
        sourceFile={new File(['x'], 'banner.jpg', { type: 'image/jpeg' })}
        config={IMAGE_CROP_PRESETS.custom}
        onCancel={() => {}}
        onConfirm={() => {}}
      />
    );
    expect(screen.getByText('Crop Image')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Original' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '4:3' })).toBeInTheDocument();
  });
});
