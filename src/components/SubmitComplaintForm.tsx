import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import type { ComplaintCategory, ComplaintRecord, PriorityLevel } from '../types';
import {
  CAMPUS_BUILDINGS,
  COMPLAINT_CATEGORIES,
  PRIORITY_LEVELS,
} from '../lib/constants';
import { apiRequest } from '../lib/api';
import { CategoryIcon, getCategoryTileClasses } from './ui';

interface SubmitComplaintFormProps {
  onSubmitted: (complaint: ComplaintRecord) => void;
}

export function SubmitComplaintForm({ onSubmitted }: SubmitComplaintFormProps) {
  const [category, setCategory] = useState<ComplaintCategory>('Electricity');
  const [title, setTitle] = useState('');
  const [building, setBuilding] = useState(CAMPUS_BUILDINGS[0]);
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successCode, setSuccessCode] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Upload a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be smaller than 4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageName(file.name);
      }
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImageDataUrl('');
    setImageName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessCode('');
    setSubmitting(true);

    try {
      const res = await apiRequest<{ complaint: ComplaintRecord }>('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({
          category,
          title,
          building,
          location,
          priority,
          description,
          imageDataUrl: imageDataUrl || undefined,
        }),
      });
      setSuccessCode(res.complaint.code);
      setTitle('');
      setLocation('');
      setDescription('');
      clearImage();
      onSubmitted(res.complaint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your complaint.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[820px] rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="font-display text-xl font-bold text-[#0B2545]">
          Submit a Maintenance Complaint
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose the matching maintenance category, campus location, and provide a clear
          description so our facilities team can respond quickly.
        </p>
      </div>

      {successCode && (
        <div className="mt-5 flex items-center gap-2.5 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
          <span>
            Complaint <strong className="font-mono">{successCode}</strong> has been submitted and
            queued for review.
          </span>
        </div>
      )}

      {error && (
        <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Category Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Maintenance Category
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {COMPLAINT_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#1D75E5] bg-[#EFF6FF] ring-2 ring-[#1D75E5]/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${getCategoryTileClasses(cat)}`}
                  >
                    <CategoryIcon category={cat} className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold leading-snug text-[#0B2545]">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="cmp-title" className="block text-xs font-semibold text-slate-700">
            Problem Summary
          </label>
          <input
            id="cmp-title"
            type="text"
            required
            minLength={4}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Overhead projector flickers during morning lectures"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
          />
        </div>

        {/* Building & Location */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cmp-building" className="block text-xs font-semibold text-slate-700">
              Campus Building
            </label>
            <select
              id="cmp-building"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
            >
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cmp-location" className="block text-xs font-semibold text-slate-700">
              Floor / Room / Specific Area
            </label>
            <input
              id="cmp-location"
              type="text"
              required
              maxLength={140}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., 2nd Floor, Room 204, West Wall"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
            />
          </div>
        </div>

        {/* Priority */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">Urgency / Priority</label>
          <div className="mt-1.5 inline-flex w-full rounded-lg bg-slate-100 p-1 sm:w-auto">
            {PRIORITY_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setPriority(lvl)}
                className={`flex-1 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap sm:flex-none cursor-pointer ${
                  priority === lvl
                    ? 'bg-white text-[#0A3D8F] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2545]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="cmp-description" className="block text-xs font-semibold text-slate-700">
            Detailed Description
          </label>
          <textarea
            id="cmp-description"
            required
            rows={4}
            minLength={10}
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, when you noticed it, and whether it affects classes or safety..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
          />
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Problem Photo (Optional)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          {!imageDataUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-1.5 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition-colors hover:border-[#1D75E5] hover:bg-[#EFF6FF]/40 cursor-pointer"
            >
              <ImagePlus className="h-6 w-6 text-[#1D75E5]" />
              <span className="mt-2 text-sm font-semibold text-[#0B2545]">
                Click to upload photo evidence
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                JPEG, PNG, or WebP up to 4 MB
              </span>
            </button>
          ) : (
            <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <img
                src={imageDataUrl}
                alt="Preview of uploaded complaint evidence"
                className="max-h-56 w-full object-cover"
              />
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="truncate font-medium text-slate-700">{imageName}</span>
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1 font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#0A3D8F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#083273] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
