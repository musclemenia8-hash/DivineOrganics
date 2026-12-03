import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Save, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { saveSiteSetting, uploadMediaFile } from '../../lib/storeService';
import { isSafeMediaUrl } from '../../lib/validation';
import { MediaSettings, StorefrontSettings } from '../../types';

export const AdminMedia: React.FC = () => {
  const { media, storefront, refreshData, showToast } = useStore();
  const [draftMedia, setDraftMedia] = useState<MediaSettings>(() => {
    const cloned = JSON.parse(JSON.stringify(media)) as MediaSettings;
    cloned.heroVideos = cloned.heroVideos.slice(0, 4);
    cloned.heroImages = cloned.heroImages.slice(0, 4);
    cloned.videoShowcaseIndex = Math.min(3, Math.max(0, Number(cloned.videoShowcaseIndex) || 0));
    return cloned;
  });
  const [logoUrl, setLogoUrl] = useState(storefront.logoUrl || '');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const configuredVideoCount = draftMedia.heroVideos.filter((v) => isSafeMediaUrl(v.url)).length;
  const configuredImageCount = draftMedia.heroImages.filter((img) => isSafeMediaUrl(img.url)).length;
  const isHeroComplete = configuredVideoCount === 4 && configuredImageCount === 4;

  const handleUpload = async (
    key: string,
    path: string,
    file: File,
    onDone: (url: string) => void
  ) => {
    setUploadingKey(key);
    try {
      const url = await uploadMediaFile(
        file,
        `${path}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      );
      onDone(url);
      showToast(`Uploaded ${key}`);
    } catch {
      showToast('Upload failed — you can paste a direct HTTPS or local media URL.', 'error');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const strictPayload: MediaSettings = {
        ...draftMedia,
        heroVideos: draftMedia.heroVideos.slice(0, 4),
        heroImages: draftMedia.heroImages.slice(0, 4),
        videoShowcaseIndex: Math.min(3, Math.max(0, Number(draftMedia.videoShowcaseIndex) || 0)),
      };
      await saveSiteSetting<MediaSettings>('media', strictPayload);
      if (logoUrl !== storefront.logoUrl) {
        await saveSiteSetting<StorefrontSettings>('storefront', {
          ...storefront,
          logoUrl: logoUrl.trim(),
        });
      }
      await refreshData(true);
      showToast('Saved all media slots (4 Hero Videos + 4 Hero Images) to Firestore');
    } catch {
      showToast('Unable to save media settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Media Slots Manager</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Upload official brand assets: Brand Logo, EXACTLY 4 Hero Videos followed by 4 Hero Images (Total: 8), 4 Kashmir Collage Squares, PROMO-BANNER-01, and Footer Media.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="self-start sm:self-auto px-5 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving Media...' : 'Save All Media Changes'}</span>
        </button>
      </div>

      {/* Hero 4+4 Configuration Completeness Validation Banner */}
      <div
        className={`rounded-xl p-4 border flex items-start gap-3 text-xs sm:text-sm ${
          isHeroComplete
            ? 'bg-[#263D2B] text-[#F5E3D8] border-[#263D2B]'
            : 'bg-[#263D2B] text-[#F5E3D8] border-[#A66A3F]'
        }`}
      >
        {isHeroComplete ? (
          <CheckCircle2 className="w-5 h-5 text-[#A66A3F] shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-[#A66A3F] shrink-0 mt-0.5" />
        )}
        <div>
          <p className="font-semibold">
            Hero Slider Sequence Status: {configuredVideoCount} / 4 Videos Configured ·{' '}
            {configuredImageCount} / 4 Images Configured (Total 8 Slots)
          </p>
          <p className="text-xs text-[#F5E3D8]/80 mt-0.5">
            {isHeroComplete
              ? 'All 4 hero videos and 4 hero images are configured in strict order: Videos 1–4 followed by Images 5–8.'
              : 'Incomplete slots are flagged honestly — empty slots are never filled by duplicating existing media.'}
          </p>
        </div>
      </div>

      {/* Official Brand Logo */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-3">
        <h2 className="font-serif text-lg text-[#263D2B]">Official Brand Logo Slot</h2>
        <p className="text-xs text-[#263D2B]/75">
          Upload your official DIVINE ORGANICS logo image (PNG/SVG/WebP). Never distorted or altered.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://... or /assets/... (Official Logo URL)"
            className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25"
          />
          <label className="px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingKey === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload('logo', 'brand/logo', f, (url) => setLogoUrl(url));
              }}
            />
          </label>
        </div>
      </section>

      {/* Hero Slider Timing + Video Showcase Selection */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#263D2B] mb-1">
            Hero Slide Duration (milliseconds, recommended 3500–4500)
          </label>
          <input
            type="number"
            min={2500}
            max={10000}
            step={100}
            value={draftMedia.heroSlideDurationMs}
            onChange={(e) =>
              setDraftMedia({
                ...draftMedia,
                heroSlideDurationMs: Number(e.target.value) || 4200,
              })
            }
            className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#263D2B] mb-1">
            Video Showcase Section (Reuses Selected Hero Video 1–4)
          </label>
          <select
            value={draftMedia.videoShowcaseIndex}
            onChange={(e) =>
              setDraftMedia({ ...draftMedia, videoShowcaseIndex: Number(e.target.value) || 0 })
            }
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25"
          >
            {draftMedia.heroVideos.slice(0, 4).map((v, i) => (
              <option key={v.id} value={i}>
                Video {i + 1}: {v.productLabel} ({v.id})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* EXACTLY 4 Hero Video Slots (Slides 1–4) */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-serif text-lg text-[#263D2B]">
            Hero Videos (Slides 1–4 · Strict Video Sequence)
          </h2>
          <p className="text-xs text-[#263D2B]/75">
            Plays strictly first: Video 1 → Video 2 → Video 3 → Video 4.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draftMedia.heroVideos.slice(0, 4).map((slot, idx) => (
            <div key={slot.id} className="p-4 rounded-xl bg-[#263D2B] text-[#F5E3D8] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#F5E3D8]">
                  Slide {idx + 1} (Video {idx + 1} of 4): {slot.productLabel}
                </span>
                <span className="font-mono text-[10px] text-[#A66A3F]">{slot.id}</span>
              </div>
              <input
                type="text"
                value={slot.title}
                onChange={(e) => {
                  const next = [...draftMedia.heroVideos];
                  next[idx] = { ...slot, title: e.target.value };
                  setDraftMedia({ ...draftMedia, heroVideos: next });
                }}
                placeholder="Slide title"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
              />
              <input
                type="text"
                value={slot.url}
                onChange={(e) => {
                  const next = [...draftMedia.heroVideos];
                  next[idx] = { ...slot, url: e.target.value };
                  setDraftMedia({ ...draftMedia, heroVideos: next });
                }}
                placeholder="Video URL (.mp4 / .webm)"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
              />
              <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === slot.id ? 'Uploading...' : `Upload Video ${idx + 1}`}</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleUpload(slot.id, `hero/videos/${slot.id}`, f, (url) => {
                        setDraftMedia((prev) => {
                          const copy = [...prev.heroVideos];
                          copy[idx] = { ...copy[idx], url };
                          return { ...prev, heroVideos: copy };
                        });
                      });
                    }
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* EXACTLY 4 Hero Image Slots (Slides 5–8) */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-serif text-lg text-[#263D2B]">
            Hero Images (Slides 5–8 · Strict Image Sequence)
          </h2>
          <p className="text-xs text-[#263D2B]/75">
            Plays strictly after the 4 videos: Image 1 → Image 2 → Image 3 → Image 4 → repeats to Video 1.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draftMedia.heroImages.slice(0, 4).map((slot, idx) => (
            <div key={slot.id} className="p-4 rounded-xl bg-[#263D2B] text-[#F5E3D8] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#F5E3D8]">
                  Slide {idx + 5} (Image {idx + 1} of 4) · {slot.id}
                </span>
                <span className="text-[10px] text-[#F5E3D8]/75">
                  {isSafeMediaUrl(slot.url) ? 'Configured' : 'Empty Slot'}
                </span>
              </div>
              <input
                type="text"
                value={slot.url}
                onChange={(e) => {
                  const next = [...draftMedia.heroImages];
                  next[idx] = { ...slot, url: e.target.value };
                  setDraftMedia({ ...draftMedia, heroImages: next });
                }}
                placeholder="Image URL"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
              />
              <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === slot.id ? 'Uploading...' : `Upload Hero Image ${idx + 1}`}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleUpload(slot.id, `hero/images/${slot.id}`, f, (url) => {
                        setDraftMedia((prev) => {
                          const copy = [...prev.heroImages];
                          copy[idx] = { ...copy[idx], url };
                          return { ...prev, heroImages: copy };
                        });
                      });
                    }
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Kashmir Collage Square Slots */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg text-[#263D2B]">
              Kashmir-Inspired 2×2 Square Collage (4 Independent Slots)
            </h2>
            <p className="text-xs text-[#263D2B]/75">
              Upload all 4 Kashmir Heritage photographs together or update individual square tiles below.
            </p>
          </div>
          <label className="self-start sm:self-auto px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>
              {uploadingKey === 'collage-batch'
                ? 'Uploading 4 Photos...'
                : 'Batch Upload 4 Kashmir Photos'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []).filter((f) =>
                  f.type.startsWith('image/')
                );
                if (files.length === 0) return;
                const batch = files.slice(0, 4);
                setUploadingKey('collage-batch');
                try {
                  const urls: string[] = [];
                  for (let i = 0; i < batch.length; i++) {
                    const tileId = draftMedia.collageImages[i]?.id || `KASHMIR-TILE-0${i + 1}`;
                    const url = await uploadMediaFile(
                      batch[i],
                      `collage/${tileId}-${Date.now()}-${batch[i].name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
                    );
                    urls.push(url);
                  }
                  setDraftMedia((prev) => {
                    const copy = [...prev.collageImages];
                    urls.forEach((u, i) => {
                      if (copy[i]) copy[i] = { ...copy[i], url: u };
                    });
                    return { ...prev, collageImages: copy };
                  });
                  showToast(
                    files.length === 4
                      ? 'Uploaded all 4 Kashmir Heritage photos. Click Save All Media Changes.'
                      : `Uploaded ${batch.length} Kashmir photo(s) (strictly 4 tiles supported).`
                  );
                } catch {
                  showToast('Batch upload failed for Kashmir Heritage photos.', 'error');
                } finally {
                  setUploadingKey(null);
                  e.target.value = '';
                }
              }}
            />
          </label>
        </div>
        {/* Live Zero-Gap 2x2 Preview */}
        <div className="max-w-xs space-y-1.5">
          <p className="text-[11px] font-semibold text-[#263D2B]">
            Live Zero-Gap 2×2 Preview (Edge-to-Edge, No Gaps/Borders)
          </p>
          <div className="grid grid-cols-2 grid-rows-2 gap-0 p-0 m-0 border-0 overflow-hidden leading-none bg-[#263D2B]">
            {draftMedia.collageImages.slice(0, 4).map((tile, idx) => (
              <div
                key={`preview-${tile.id}`}
                className="aspect-square w-full h-full p-0 m-0 border-0 rounded-none overflow-hidden bg-[#263D2B]"
              >
                {isSafeMediaUrl(tile.url) ? (
                  <img
                    src={tile.url}
                    alt={tile.title || `Kashmir Heritage ${idx + 1}`}
                    style={{ objectPosition: tile.objectPosition || '50% 50%' }}
                    className="block w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-[#F5E3D8]/60">
                    Tile {idx + 1}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {draftMedia.collageImages.map((tile, idx) => (
            <div key={tile.id} className="p-4 rounded-xl bg-[#263D2B] text-[#F5E3D8] space-y-2">
              <span className="font-mono text-xs font-semibold text-[#F5E3D8]">{tile.id}</span>
              <input
                type="text"
                value={tile.url}
                onChange={(e) => {
                  const next = [...draftMedia.collageImages];
                  next[idx] = { ...tile, url: e.target.value };
                  setDraftMedia({ ...draftMedia, collageImages: next });
                }}
                placeholder="Square image URL"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
              />
              <select
                value={tile.objectPosition || '50% 50%'}
                onChange={(e) => {
                  const next = [...draftMedia.collageImages];
                  next[idx] = { ...tile, objectPosition: e.target.value };
                  setDraftMedia({ ...draftMedia, collageImages: next });
                }}
                aria-label={`${tile.id} crop focal point`}
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
              >
                <option value="50% 50%">Focal Point: Center (50% 50%)</option>
                <option value="50% 20%">Focal Point: Top (50% 20%)</option>
                <option value="50% 80%">Focal Point: Bottom (50% 80%)</option>
                <option value="20% 50%">Focal Point: Left (20% 50%)</option>
                <option value="80% 50%">Focal Point: Right (80% 50%)</option>
              </select>
              <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === tile.id ? 'Uploading...' : 'Upload Square Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleUpload(tile.id, `collage/${tile.id}`, f, (url) => {
                        setDraftMedia((prev) => {
                          const copy = [...prev.collageImages];
                          copy[idx] = { ...copy[idx], url };
                          return { ...prev, collageImages: copy };
                        });
                      });
                    }
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* Promotional Banner (PROMO-BANNER-01) */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg text-[#263D2B]">
            Promotional Banner ({draftMedia.promoBanner.id || 'PROMO-BANNER-01'})
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#263D2B]">
            <input
              type="checkbox"
              checked={draftMedia.promoBanner.active}
              onChange={(e) =>
                setDraftMedia({
                  ...draftMedia,
                  promoBanner: { ...draftMedia.promoBanner, active: e.target.checked },
                })
              }
            />
            <span>Active on Homepage</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={draftMedia.promoBanner.imageUrl}
            onChange={(e) =>
              setDraftMedia({
                ...draftMedia,
                promoBanner: { ...draftMedia.promoBanner, imageUrl: e.target.value },
              })
            }
            placeholder="Banner image URL"
            className="px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25"
          />
          <input
            type="text"
            value={draftMedia.promoBanner.destinationUrl}
            onChange={(e) =>
              setDraftMedia({
                ...draftMedia,
                promoBanner: { ...draftMedia.promoBanner, destinationUrl: e.target.value },
              })
            }
            placeholder="Destination URL (e.g., /products or /categories/honey)"
            className="px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25"
          />
        </div>
        <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploadingKey === 'promo' ? 'Uploading...' : 'Upload PROMO-BANNER-01'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                void handleUpload('promo', 'banners/PROMO-BANNER-01', f, (url) =>
                  setDraftMedia((prev) => ({
                    ...prev,
                    promoBanner: { ...prev.promoBanner, imageUrl: url },
                  }))
                );
              }
            }}
          />
        </label>
      </section>

      {/* Footer Media Slots */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4">
        <h2 className="font-serif text-lg text-[#263D2B]">
          Footer Media Strip (1 Kashmir Image · 2 Product Images · 1 Video)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {draftMedia.footerMedia.map((item, idx) => (
            <div key={item.id} className="p-4 rounded-xl bg-[#263D2B] text-[#F5E3D8] space-y-2">
              <span className="font-mono text-xs font-semibold text-[#F5E3D8]">
                {item.id} · {item.label}
              </span>
              <input
                type="text"
                value={item.url}
                onChange={(e) => {
                  const next = [...draftMedia.footerMedia];
                  next[idx] = { ...item, url: e.target.value };
                  setDraftMedia({ ...draftMedia, footerMedia: next });
                }}
                placeholder={item.slotType === 'video' ? 'Footer video URL' : 'Footer image URL'}
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
              />
              <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === item.id ? 'Uploading...' : 'Upload Asset'}</span>
                <input
                  type="file"
                  accept={item.slotType === 'video' ? 'video/*' : 'image/*'}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleUpload(item.id, `footer/${item.id}`, f, (url) => {
                        setDraftMedia((prev) => {
                          const copy = [...prev.footerMedia];
                          copy[idx] = { ...copy[idx], url };
                          return { ...prev, footerMedia: copy };
                        });
                      });
                    }
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
};
