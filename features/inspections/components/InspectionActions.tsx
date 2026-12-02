"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Camera, ImagePlus, X } from "lucide-react";
import { ImageLightbox } from "@/components/shared/ImageLightbox";
import { MAX_INSPECTION_PHOTOS, useInspectionOutcome } from "@/features/tasks/hooks/useTasks";
import { preparePhotos } from "@/features/tasks/lib/photoLimits";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { cn } from "@/lib/utils/cn";

const RATINGS = Array.from({ length: 10 }, (_, i) => i + 1);

interface InspectionActionsProps {
  /** The selected, completed task occurrences being inspected. */
  occurrences: { taskId: string; date: string }[];
  /** Called once the inspection is saved (or the complaint raised), to clear the selection. */
  onDone: () => void;
}

/**
 * Supervisor inspection actions for the selected tasks: optional rating, a note, up to 5 photos
 * (camera or gallery, previewed as thumbnails that can be opened or removed), then either
 * "Mark as Complaint" (note required — raises a complaint with the note and photos, notifying the
 * cleaners, management and supervisors) or "Complete Inspection" (note and photos optional).
 */
export function InspectionActions({ occurrences, onDone }: InspectionActionsProps) {
  const outcome = useInspectionOutcome();
  const [rating, setRating] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [validation, setValidation] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const full = photos.length >= MAX_INSPECTION_PHOTOS;
  const pending = outcome.isPending;

  async function addPhotos(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    // Snapshot first: the input is cleared right after this handler returns.
    const picked = Array.from(fileList);
    const room = Math.max(0, MAX_INSPECTION_PHOTOS - photos.length);
    const accepted = picked.slice(0, room);
    const dropped = picked.length - accepted.length;
    setNotice(
      dropped > 0
        ? `You can add up to ${MAX_INSPECTION_PHOTOS} photos, so ${dropped} ${dropped === 1 ? "wasn't" : "weren't"} added.`
        : null,
    );
    if (accepted.length === 0) return;
    const prepared = await preparePhotos(accepted);
    setPhotos((prev) => [...prev, ...prepared].slice(0, MAX_INSPECTION_PHOTOS));
  }

  function removePhoto(index: number) {
    setNotice(null);
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  function submit(kind: "complete" | "complaint") {
    setValidation(null);
    if (occurrences.length === 0) return;
    if (kind === "complaint" && !note.trim()) {
      setValidation("Add a note describing the problem to raise a complaint.");
      return;
    }
    outcome.mutate(
      { occurrences, outcome: kind, rating: rating ?? undefined, note, photos },
      { onSuccess: onDone },
    );
  }

  const error = validation ?? (outcome.error ? getErrorMessage(outcome.error) : null);

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          addPhotos(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addPhotos(e.target.files);
          e.target.value = "";
        }}
      />

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-grey-500">
          Rating <span className="text-grey-400">(optional)</span>
        </p>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {RATINGS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating((prev) => (prev === value ? null : value))}
              aria-pressed={rating === value}
              disabled={pending}
              className={cn(
                "rounded-xl border py-2 text-sm font-medium transition-colors",
                rating === value ? "border-primary bg-primary text-white" : "border-grey-300 text-on-surface hover:bg-grey-100",
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setValidation(null);
        }}
        placeholder="Add a note (optional; required to raise a complaint)"
        rows={2}
        maxLength={2048}
        disabled={pending}
        className="w-full resize-none rounded-xl border border-grey-300 p-3 text-sm text-on-surface outline-none focus:border-primary"
      />

      <div>
        <p className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-grey-500">
          <span>
            Photos <span className="text-grey-400">(optional)</span>
          </span>
          <span className={cn("font-medium normal-case tracking-normal", full ? "text-primary" : "text-grey-400")}>
            {photos.length}/{MAX_INSPECTION_PHOTOS}
          </span>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={full || pending}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-grey-300 py-2.5 text-sm font-medium text-grey-700 transition-colors hover:bg-grey-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <Camera size={18} aria-hidden="true" />
            Take Photo
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={full || pending}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-grey-300 py-2.5 text-sm font-medium text-grey-700 transition-colors hover:bg-grey-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <ImagePlus size={18} aria-hidden="true" />
            Add Photos
          </button>
        </div>
        {photos.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {previews.map((url, index) => (
              <div key={url} className="relative h-16 w-16 overflow-hidden rounded-lg bg-grey-100">
                <button
                  type="button"
                  onClick={() => setLightboxUrl(url)}
                  aria-label={`View photo ${index + 1}`}
                  className="block h-full w-full"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  disabled={pending}
                  aria-label={`Remove photo ${index + 1}`}
                  className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
        {notice && <p className="mt-2 rounded-lg bg-grey-50 px-3 py-2 text-xs text-grey-600">{notice}</p>}
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-1.5 rounded-lg bg-error/10 px-3 py-2 text-xs font-medium text-error">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {rating !== null && (
        <p className="text-xs text-grey-500">A rated inspection can&apos;t be a complaint. Clear the rating to raise one.</p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => submit("complaint")}
          disabled={pending || rating !== null}
          className="flex-1 rounded-xl bg-[#ED5F25] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending && outcome.variables?.outcome === "complaint" ? "Submitting…" : "Mark as Complaint"}
        </button>
        <button
          type="button"
          onClick={() => submit("complete")}
          disabled={pending}
          className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending && outcome.variables?.outcome === "complete" ? "Saving…" : "Complete Inspection"}
        </button>
      </div>

      <ImageLightbox src={lightboxUrl} onClose={() => setLightboxUrl(null)} />
    </div>
  );
}
