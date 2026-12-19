'use client';

import * as React from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api';
import {
  FashionModel,
  ModelCategory,
  SkinUndertone,
  studioApi,
  UserStudioQuota,
} from '@/lib/studioApi';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

interface UploadModelModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: (model: FashionModel, quota: UserStudioQuota) => void;
}

export function UploadModelModal({ open, onOpenChange, onUploaded }: UploadModelModalProps) {
  const pushToast = useEraFitStore((s) => s.pushToast);

  const [file, setFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [fileError, setFileError] = React.useState<string | null>(null);

  const [name, setName] = React.useState('My Private Fit Twin');
  const [category, setCategory] = React.useState<ModelCategory>('FEMALE');
  const [undertone, setUndertone] = React.useState<SkinUndertone>('WARM');
  const [heightCm, setHeightCm] = React.useState('');
  const [chestCm, setChestCm] = React.useState('');
  const [waistCm, setWaistCm] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleCandidateFile(candidate: File | undefined | null) {
    setFileError(null);
    if (!candidate) return;

    if (!ALLOWED_TYPES.has(candidate.type.toLowerCase())) {
      setFileError('Unsupported file format. Please select a JPG, PNG, or WebP photo.');
      return;
    }
    if (candidate.size > MAX_FILE_BYTES) {
      setFileError('Image is too large. Maximum supported file size is 8MB.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(candidate);
    setPreviewUrl(URL.createObjectURL(candidate));
  }

  function handleClearFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setFileError('Please upload a full-body JPG, PNG, or WebP photo.');
      return;
    }
    if (!name.trim()) {
      setFileError('Please give your uploaded model a name.');
      return;
    }

    setSubmitting(true);
    setFileError(null);

    try {
      const formData = new FormData();
      formData.append('photo', file);
      formData.append('name', name.trim());
      formData.append('category', category);
      formData.append('undertone', undertone);
      formData.append('isDefault', 'true');

      if (heightCm.trim()) formData.append('heightCm', heightCm.trim());
      if (chestCm.trim()) formData.append('chestCm', chestCm.trim());
      if (waistCm.trim()) formData.append('waistCm', waistCm.trim());

      const res = await studioApi.uploadModel(formData);
      onUploaded(res.model, res.quota);
      pushToast({
        title: 'Private Photo Saved',
        description: `${res.model.name} is ready for outfit try-ons and stays private to your account.`,
      });
      handleClearFile();
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Unable to upload photo right now.';
      setFileError(message);
      pushToast({ title: 'Upload failed', description: message, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-h-[90vh] max-w-2xl overflow-y-auto"
    >
      <DialogHeader>
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-emerald-300">
          Encrypted Client Upload
        </p>
        <DialogTitle className="text-3xl">Upload Your Own Photo</DialogTitle>
        <DialogDescription>
          Try archival and modern outfits on your own full-body portrait while retaining full
          deletion control.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Privacy Assurance Bar */}
        <div className="flex items-center gap-2.5 rounded-md border border-emerald-400/25 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200">
          <Lock className="h-4 w-4 shrink-0 text-emerald-300" />
          <span>
            <strong className="font-semibold text-emerald-100">
              Private by default &bull; Encrypted &bull; Delete anytime
            </strong>{' '}
            — visible solely to you and never used for training.
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          {/* Drag-and-Drop Photo Dropzone / Preview */}
          <div className="space-y-2 md:col-span-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleCandidateFile(e.target.files?.[0])}
            />

            {previewUrl && file ? (
              <div className="overflow-hidden rounded-md border border-white/[0.1] bg-[#18181E]">
                <div className="relative aspect-[3/4] w-full bg-[#0E0E12]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Uploaded model preview"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F1E8]">{file.name}</p>
                    <p className="text-[11px] text-[#9A958C]">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleClearFile}
                    className="h-8 px-2 text-[#9A958C] hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleCandidateFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'flex aspect-[3/4] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed p-5 text-center transition-colors',
                  dragActive
                    ? 'border-[#D8B979] bg-[#1F1D18]'
                    : 'border-white/15 bg-[#18181E] hover:border-[#D8B979]/45'
                )}
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md border border-white/[0.1] bg-[#111115] text-[#D8B979]">
                  <ImagePlus className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-[#F5F1E8]">Drop full-body photo</p>
                <p className="mt-1 text-xs text-[#9A958C]">
                  or click to browse JPG, PNG, WebP (max 8MB)
                </p>
              </div>
            )}
          </div>

          {/* Checklist & Optional Measurements */}
          <div className="space-y-4 md:col-span-7">
            <div className="rounded-md border border-white/[0.08] bg-[#18181E] p-4 text-xs">
              <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[#9A958C]">
                Atelier Photo Guidelines
              </p>
              <ul className="space-y-1.5">
                <li className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Stand straight in even daylight facing camera
                </li>
                <li className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Full body visible from head to shoes
                </li>
                <li className="flex items-center gap-2 text-rose-300">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  Avoid oversized coats or group photos
                </li>
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="upload-model-name" className="text-xs uppercase tracking-wider text-[#9A958C]">
                  Model Name
                </Label>
                <Input
                  id="upload-model-name"
                  value={name}
                  maxLength={60}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. My Studio Photo"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-[#9A958C]">Category</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['FEMALE', 'MALE'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        'rounded-md border py-2 text-xs font-medium transition-colors',
                        category === cat
                          ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                          : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:text-[#F5F1E8]'
                      )}
                    >
                      {cat === 'FEMALE' ? 'Female' : 'Male'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-[#9A958C]">
                  Undertone
                </Label>
                <div className="grid grid-cols-3 gap-1">
                  {(['WARM', 'NEUTRAL', 'COOL'] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setUndertone(tone)}
                      className={cn(
                        'rounded-md border py-2 text-[11px] font-medium transition-colors',
                        undertone === tone
                          ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                          : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:text-[#F5F1E8]'
                      )}
                    >
                      {tone.charAt(0) + tone.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-md border border-white/[0.08] bg-[#18181E] p-3.5">
              <p className="text-xs font-medium text-[#F5F1E8]">
                Optional Measurements{' '}
                <span className="font-normal text-[#9A958C]">(for XS–XXL sizing)</span>
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="upload-height" className="text-[11px] text-[#9A958C]">
                    Height (cm)
                  </Label>
                  <Input
                    id="upload-height"
                    type="number"
                    min={130}
                    max={220}
                    placeholder="168"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="bg-[#111115]"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="upload-chest" className="text-[11px] text-[#9A958C]">
                    Chest (cm)
                  </Label>
                  <Input
                    id="upload-chest"
                    type="number"
                    min={65}
                    max={155}
                    placeholder="92"
                    value={chestCm}
                    onChange={(e) => setChestCm(e.target.value)}
                    className="bg-[#111115]"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="upload-waist" className="text-[11px] text-[#9A958C]">
                    Waist (cm)
                  </Label>
                  <Input
                    id="upload-waist"
                    type="number"
                    min={50}
                    max={145}
                    placeholder="76"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    className="bg-[#111115]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {fileError && (
          <p className="rounded-md border border-rose-500/35 bg-[#1F1215] px-3.5 py-2 text-xs font-medium text-rose-300">
            {fileError}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-5">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!file || submitting} className="gap-2">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading Securely...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Save Private Model
              </>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
