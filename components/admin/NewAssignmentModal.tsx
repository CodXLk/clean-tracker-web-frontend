"use client";

import {
  useForm,
  useFormContext,
  useFieldArray,
  useWatch,
  Controller,
  FormProvider,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X, Search, Check, Plus, Trash2, Clock, MapPin, BookmarkPlus, LayoutList, Repeat, Layers, ChevronDown, Package, Image as ImageIcon } from "lucide-react";
import { useEffect, useCallback, useMemo, useRef, useState, createContext, useContext } from "react";
import { cn } from "@/lib/utils/cn";
import { SearchableSelect, type SelectOption } from "@/features/user-management/components/SearchableSelect";
import { WorkingDaysSelector } from "@/features/user-management/components/WorkingDaysSelector";
import { RecurrenceDialog, summarizeRecurrence } from "@/features/workforce/components/RecurrenceEditor";
import { useSites } from "@/features/user-management/hooks/useSites";
import { useFloors, useCreateFloor } from "@/features/user-management/hooks/useFloors";
import { useAreas, useCreateArea } from "@/features/user-management/hooks/useAreas";
import { useAreaGroups } from "@/features/user-management/hooks/useAreaGroups";
import { NameFormModal } from "@/components/admin/NameFormModal";
import { useSiteCleaners, useSiteSupervisors, useSiteCleanerProfiles } from "@/features/user-management/hooks/useSiteAssignments";
import { useSiteOutsourceProject } from "@/features/outsource/hooks/useOutsourceProjects";
import { useCreateAssignment, useUpdateAssignment, useAssignment, useTaskNameSuggestions, uploadTaskReferencePhotos, useOccurrences } from "@/features/workforce/hooks/useAssignments";
import { computeTaskSlots, defaultGeneralStartTime, generalWindowFor } from "@/features/workforce/lib/generalStartTime";
import { useSaveDraft, useDeleteDraft } from "@/features/workforce/hooks/useDrafts";
import { useTaskTemplates, useSaveTaskTemplate } from "@/features/workforce/hooks/useTaskTemplates";
import { useInventoryItems } from "@/features/inventory/hooks/useInventory";
import { PriorityFlagMenu } from "@/features/workforce/components/PriorityFlagMenu";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import type { Cleaner } from "@/features/cleaners/schemas/cleaner.schema";
import { isWorkOrderOnlySite, type DayOfWeek } from "@/features/user-management/schemas/site.schema";
import {
  AssignmentFormSchema,
  WORK_TYPE_LABELS,
  RECURRENCE_TYPE_LABELS,
  WEEK_OF_MONTH_OPTIONS,
  DEFAULT_TASK_DURATION_MINUTES,
  allTasksOf,
  taskToCreateFormInput,
  type AssignmentFormInput,
  type WorkType,
  type RecurrenceType,
} from "@/features/workforce/schemas/assignment.schema";
import { DateInput } from "@/components/shared/DateInput";
import { formatDate } from "@/lib/utils/format";

export type AssignmentFormData = AssignmentFormInput;

/**
 * Holds pending reference-photo File[] for HIGH-critical tasks, keyed by each task's
 * client-only refPhotoKey. Files can't live in react-hook-form (zod strips them), so
 * they're stashed here and uploaded per created task after the assignment is saved.
 */
const ReferencePhotosContext = createContext<{
  get: (key: string) => File[];
  set: (key: string, files: File[]) => void;
} | null>(null);

/** Per-task criticality selector; HIGH reveals a note + reference-photo picker. */
function CriticalTaskEditor({
  groupIndex,
  taskIndex,
  variant = "full",
  onLevelChange,
}: {
  groupIndex: number;
  taskIndex: number;
  /** "flag": just the priority flag; "details": just the HIGH note/photos; "full": both. */
  variant?: "full" | "flag" | "details";
  /** Notified when the level changes (lets the row auto-expand to reveal the HIGH details). */
  onLevelChange?: (level: "LOW" | "MEDIUM" | "HIGH") => void;
}) {
  const { control, register, setValue } = useFormContext<AssignmentFormInput>();
  const photos = useContext(ReferencePhotosContext);
  const base = `groups.${groupIndex}.tasks.${taskIndex}` as const;
  const level = useWatch({ control, name: `${base}.criticalLevel` }) ?? "LOW";
  const refPhotoKey = useWatch({ control, name: `${base}.refPhotoKey` });
  const files = refPhotoKey && photos ? photos.get(refPhotoKey) : [];

  const previews = useMemo(
    () => (files ?? []).map((f) => ({ name: f.name, url: URL.createObjectURL(f) })),
    [files],
  );
  useEffect(() => {
    return () => previews.forEach((p) => URL.revokeObjectURL(p.url));
  }, [previews]);

  function selectLevel(next: "LOW" | "MEDIUM" | "HIGH") {
    setValue(`${base}.criticalLevel`, next, { shouldDirty: true });
    if (next === "HIGH" && !refPhotoKey) {
      setValue(`${base}.refPhotoKey`, crypto.randomUUID(), { shouldDirty: true });
    }
    onLevelChange?.(next);
  }

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (picked.length === 0 || !photos) return;
    let key = refPhotoKey;
    if (!key) {
      key = crypto.randomUUID();
      setValue(`${base}.refPhotoKey`, key, { shouldDirty: true });
    }
    photos.set(key, [...(photos.get(key) ?? []), ...picked]);
  }

  function removeFile(idx: number) {
    if (!refPhotoKey || !photos) return;
    photos.set(
      refPhotoKey,
      (photos.get(refPhotoKey) ?? []).filter((_, i) => i !== idx),
    );
  }

  // Compact flag only (rendered inline next to the task name).
  if (variant === "flag") {
    return <PriorityFlagMenu level={level} taskName="this task" onChange={selectLevel} />;
  }

  // HIGH note/photos only — kept visible independent of the row's collapsed/expanded state.
  if (variant === "details") {
    if (level !== "HIGH") return null;
    return (
      <div className="mt-2 rounded-lg border border-danger/30 bg-danger/5 p-2">
        <textarea
          {...register(`${base}.criticalNote`)}
          rows={2}
          placeholder="What must the cleaner know? (shown at check-in)"
          className="w-full resize-none rounded-md border border-grey-300 bg-white px-2 py-1 text-xs text-on-surface focus:border-primary focus:outline-none"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {previews.map((p, i) => (
            <div key={p.url} className="relative h-14 w-14 overflow-hidden rounded-md border border-grey-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => removeFile(i)}
                className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl-md bg-black/60 text-white"
              >
                <X size={9} aria-hidden="true" />
              </button>
            </div>
          ))}
          <label className="flex h-14 w-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-grey-300 text-grey-500 transition-colors hover:border-primary hover:text-ink">
            <ImageIcon size={14} aria-hidden="true" />
            <span className="text-[9px]">Add</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={onPickFiles} />
          </label>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-2 pl-7">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-grey-500">Priority</span>
        <PriorityFlagMenu level={level} taskName="this task" onChange={selectLevel} showLabel />
      </div>
      {level === "HIGH" && (
        <div className="mt-2 rounded-lg border border-danger/30 bg-danger/5 p-2">
          <textarea
            {...register(`${base}.criticalNote`)}
            rows={2}
            placeholder="What must the cleaner know? (shown at check-in)"
            className="w-full resize-none rounded-md border border-grey-300 bg-white px-2 py-1 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {previews.map((p, i) => (
              <div key={p.url} className="relative h-14 w-14 overflow-hidden rounded-md border border-grey-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => removeFile(i)}
                  className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl-md bg-black/60 text-white"
                >
                  <X size={9} aria-hidden="true" />
                </button>
              </div>
            ))}
            <label className="flex h-14 w-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-grey-300 text-grey-500 transition-colors hover:border-primary hover:text-ink">
              <ImageIcon size={14} aria-hidden="true" />
              <span className="text-[9px]">Add</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={onPickFiles} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

const CLEANER_GRADIENTS: Array<{ from: string; to: string }> = [
  { from: "#2B7FFF", to: "#155DFC" },
  { from: "#AD46FF", to: "#9810FA" },
  { from: "#F6339A", to: "#E60076" },
  { from: "#00BC7D", to: "#009966" },
  { from: "#FE9A00", to: "#E17100" },
];

interface NewAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  defaultDate?: Date;
  defaultTime?: string;
  /** Prefill the site + first group's floor/area (used by the scope view "+" cells). */
  defaultSiteId?: string;
  defaultFloorId?: string;
  /** Keep every location on {@link defaultFloorId} (scope view opened from a floor). */
  lockFloor?: boolean;
  defaultAreaId?: string;
  /** When adding to an area group: the group id + all member area ids (task fans out to all). */
  defaultAreaIds?: string[];
  defaultAreaGroupId?: string;
  /** Day-view quick add — seed the first task's name. */
  defaultTaskName?: string;
  /**
   * Scope-view create constraint:
   * - ONE_OFF: single date, recurrence hidden (date-view cell).
   * - DAY_WEEKLY: weekly/monthly only (no daily), defaults to the clicked weekday (day-view cell).
   * - TASK_INHERIT: load the source task and keep its recurrence (day-view task row).
   */
  scopeMode?: "ONE_OFF" | "DAY_WEEKLY" | "TASK_INHERIT";
  /** For DAY_WEEKLY: the weekday to default the weekly recurrence to. */
  scopeWeekday?: DayOfWeek;
  /** Task-row add: load this existing task's details into the create form. */
  sourceTask?: { assignmentId: string; taskId: string };
  /** When set, edit this existing assignment in place with the full form prefilled. */
  editAssignmentId?: string;
  editData?: AssignmentFormInput | null;
  /** When set, restrict the form to just this task (no add/remove of tasks/groups). */
  editTaskId?: string;
  /**
   * When set, show only this area's floor/area group (its tasks stay editable), while the
   * assignment's other areas remain in form state so they're preserved on save.
   */
  editAreaId?: string;
  /**
   * When set, the modal hands the validated form to this callback instead of creating/updating,
   * so the caller can persist across several assignments (scope-view area edit).
   */
  onSubmitOverride?: (data: AssignmentFormInput) => void;
  /** Pending flag for {@link onSubmitOverride}. */
  overrideSubmitting?: boolean;
  /** Hide assignment-level date/time/recurrence controls (area edit keeps each series' own). */
  hideSchedule?: boolean;
  /** When set, load this draft's saved form state instead of a blank form. */
  loadedDraft?: { id: string; payload: unknown } | null;
  /**
   * Work-order add-tasks mode. Locks the form to the WORK_ORDER type at a fixed site/date and
   * swaps the cleaner selection to the work order's own cleaner slots (no recurrence).
   */
  workOrderMode?: WorkOrderTaskConfig;
}

/** Config for the work-order add-tasks flow (see {@link NewAssignmentModalProps.workOrderMode}). */
export interface WorkOrderTaskConfig {
  workOrderId: string;
  poId: string;
  siteId: string;
  startDate?: string;
  /** The work order's daily start time (HH:mm) — seeds the first task's start time. */
  startTime?: string;
  /** The work order's cleaner slots offered for per-task assignment. */
  cleanerProfiles: Array<{ id: string; label: string; cleanerName?: string | null }>;
  /** The work order's supervisor slots attached to every created task. */
  supervisorProfileIds: string[];
}

function formatDateForInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function cleanerName(c: { firstName?: string | null; lastName?: string | null }): string {
  return [c.firstName, c.lastName].filter(Boolean).join(" ").trim() || "Unnamed cleaner";
}

function cleanerInitials(c: { firstName?: string | null; lastName?: string | null }): string {
  const first = c.firstName?.trim()?.[0] ?? "";
  const last = c.lastName?.trim()?.[0] ?? "";
  return (first + last).toUpperCase() || "?";
}

function emptyGroup(floorId = "", areaId = "", taskName = "", areaIds?: string[], areaGroupId?: string) {
  return {
    floorId,
    areaIds: areaIds && areaIds.length > 0 ? areaIds : areaId ? [areaId] : [],
    ...(areaGroupId ? { areaGroupId } : {}),
    tasks: (taskName
      ? [
          {
            name: taskName,
            durationMinutes: undefined,
            description: "",
            criticalLevel: "LOW",
            cleanerIds: [],
            profileIds: [],
            items: [],
            daysOfWeek: [],
            monthlyMode: "DAY_OF_MONTH",
          },
        ]
      : []) as AssignmentFormInput["groups"][number]["tasks"],
  };
}

interface Prefill {
  defaultDate?: Date;
  defaultTime?: string;
  defaultSiteId?: string;
  defaultFloorId?: string;
  defaultAreaId?: string;
  defaultAreaIds?: string[];
  defaultAreaGroupId?: string;
  defaultTaskName?: string;
  scopeMode?: "ONE_OFF" | "DAY_WEEKLY" | "TASK_INHERIT";
  scopeWeekday?: DayOfWeek;
  workOrderMode?: WorkOrderTaskConfig;
}

function buildDefaults({
  defaultDate,
  defaultTime = "",
  defaultSiteId = "",
  defaultFloorId = "",
  defaultAreaId = "",
  defaultAreaIds,
  defaultAreaGroupId,
  defaultTaskName = "",
  scopeMode,
  scopeWeekday,
  workOrderMode,
}: Prefill): AssignmentFormInput {
  const base: AssignmentFormInput = {
    workType: "GENERAL_TASK",
    siteId: defaultSiteId,
    shiftId: "",
    date: defaultDate ? formatDateForInput(defaultDate) : "",
    seriesEndDate: undefined,
    startTime: defaultTime,
    poId: "",
    groups: [emptyGroup(defaultFloorId, defaultAreaId, defaultTaskName, defaultAreaIds, defaultAreaGroupId)],
    cleanerIds: [],
    profileIds: [],
    supervisorIds: [],
    outsourceCleanerProfileIds: [],
    outsourceSupervisorProfileIds: [],
    assignPerTask: false,
    recurrenceType: "DAILY",
    recurrenceCount: 1,
    daysOfWeek: [],
    monthlyMode: "DAY_OF_MONTH",
    dayOfMonth: undefined,
    weekOfMonth: undefined,
    monthlyWeekday: undefined,
    otherRepeatWorkingDays: false,
    otherUseRecurrence: false,
    generalUseRecurrence: false,
    templateName: "",
  };
  // Work-order add-tasks: locked WORK_ORDER at the work order's site, with all of the work order's
  // cleaner slots responsible by default. Takes precedence over any scope mode so the task is
  // always a single-date work order (never a general/weekly task).
  if (workOrderMode) {
    return {
      ...base,
      workType: "WORK_ORDER",
      siteId: workOrderMode.siteId,
      // A specific clicked/seeded date wins; otherwise fall back to the work order's start date.
      date: (defaultDate ? formatDateForInput(defaultDate) : "") || workOrderMode.startDate || "",
      startTime: workOrderMode.startTime || base.startTime,
      poId: workOrderMode.poId,
      workOrderId: workOrderMode.workOrderId,
      workOrderSupervisorProfileIds: workOrderMode.supervisorProfileIds,
      profileIds: workOrderMode.cleanerProfiles.map((p) => p.id),
    };
  }
  // Date-view cell: a single one-off assignment (no recurrence, no working-day repeat).
  if (scopeMode === "ONE_OFF") {
    return { ...base, workType: "OTHER", otherRepeatWorkingDays: false, otherUseRecurrence: false };
  }
  // Day-view cell: repeats weekly on the clicked weekday by default (week/month allowed, not day).
  if (scopeMode === "DAY_WEEKLY") {
    return {
      ...base,
      workType: "PERIODICAL_TASK",
      recurrenceType: "WEEKLY",
      recurrenceCount: 1,
      daysOfWeek: scopeWeekday ? [scopeWeekday] : [],
    };
  }
  return base;
}

const inputClass =
  "rounded-xl border px-3 py-2 text-sm text-on-surface outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary";

function formatDuration(minutes?: number): string {
  if (minutes == null) return "—";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

// ── Per-task expected inventory items (optional) ──────────────────────────────

interface TaskItemsEditorProps {
  groupIndex: number;
  taskIndex: number;
  /** Incremented externally (row "Add items" button) to open the add-item input. */
  openSignal?: number;
}

function TaskItemsEditor({ groupIndex, taskIndex, openSignal = 0 }: TaskItemsEditorProps) {
  const { control } = useFormContext<AssignmentFormInput>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: `groups.${groupIndex}.tasks.${taskIndex}.items`,
  });
  const itemsQuery = useInventoryItems(true);
  const values = useWatch({ control, name: `groups.${groupIndex}.tasks.${taskIndex}.items` }) ?? [];

  const [expanded, setExpanded] = useState(false);
  const [selItem, setSelItem] = useState<string | null>(null);
  const [qty, setQty] = useState("1");

  // Open the add-item input when the row's "Add items" button is pressed.
  useEffect(() => {
    if (openSignal > 0) setExpanded(true);
  }, [openSignal]);

  const catalog = itemsQuery.data ?? [];
  const chosenIds = values.map((v) => v?.itemId);
  const options: SelectOption[] = catalog
    .filter((it) => !chosenIds.includes(it.id))
    .map((it) => ({ value: it.id, label: `${it.name} (${it.unit})` }));

  const itemById = (id: string) => catalog.find((it) => it.id === id);

  function addItem() {
    if (!selItem) return;
    const q = parseFloat(qty);
    if (!Number.isFinite(q) || q <= 0) return;
    append({ itemId: selItem, quantity: q });
    setSelItem(null);
    setQty("1");
  }

  const showList = fields.length > 0;

  if (!expanded && !showList) {
    return (
      <div className="mt-2 pl-7">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-grey-300 px-2.5 py-1 text-[11px] font-medium text-grey-600 transition-colors hover:border-primary hover:text-ink"
        >
          <Plus size={12} aria-hidden="true" />
          Add items
        </button>
      </div>
    );
  }

  return (
    <div className="mt-2 pl-7">
      <p className="mb-1.5 text-[11px] font-medium text-grey-500">Expected items (optional)</p>

      {showList && (
        <ul className="mb-2 flex flex-col gap-1">
          {fields.map((field, i) => {
            const value = values[i];
            const item = value?.itemId ? itemById(value.itemId) : undefined;
            return (
              <li
                key={field.id}
                className="flex items-center gap-2 rounded-lg border border-grey-200 bg-white px-2.5 py-1.5 text-[11px]"
              >
                <span className="min-w-0 flex-1 truncate text-on-surface">
                  {item?.name ?? "Item"}
                </span>
                <span className="shrink-0 rounded-md bg-grey-100 px-1.5 py-0.5 font-medium text-grey-600">
                  {value?.quantity} {item?.unit ?? ""}
                </span>
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() => remove(i)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-grey-500 transition-colors hover:bg-red-50 hover:text-danger"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <SearchableSelect
            label="Item"
            options={options}
            value={selItem}
            onChange={setSelItem}
            loading={itemsQuery.isLoading}
            placeholder="Select an item"
            emptyMessage="No items available"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-on-surface">Quantity</label>
          <div className="flex items-stretch gap-1.5">
            <input
              type="number"
              min="0.001"
              step="any"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              aria-label="Expected quantity"
              className={cn("w-full bg-white sm:w-20", inputClass, "border-grey-300")}
            />
            <span
              aria-label="Quantity unit"
              className="flex min-w-[3.25rem] shrink-0 items-center justify-center rounded-xl border border-grey-200 bg-grey-100 px-2 text-xs font-medium text-grey-600"
            >
              {(selItem && itemById(selItem)?.unit) || "unit"}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={addItem}
          disabled={!selItem}
          className="flex h-[38px] shrink-0 items-center justify-center gap-1 rounded-xl bg-primary px-3 text-[13px] font-medium text-white transition-colors hover:bg-primary-variant disabled:opacity-50"
        >
          <Plus size={14} aria-hidden="true" />
          Add
        </button>
      </div>
    </div>
  );
}

/** Free-text task-name input with a filtered suggestion dropdown of previously-used task names.
 *  Replaces the native <datalist> (which collided with the browser's autofill history). */
function TaskNameCombobox({
  value,
  onChange,
  onEnter,
  suggestions,
  error,
  inputRef,
}: {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  suggestions: string[];
  error?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  // A stable, non-standard field name discourages the browser's saved-value dropdown.
  const fieldName = useRef(`task-name-${Math.random().toString(36).slice(2)}`).current;

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    const list = q ? suggestions.filter((s) => s.toLowerCase().includes(q)) : suggestions;
    return list.slice(0, 50);
  }, [suggestions, value]);

  return (
    <div ref={wrapRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        name={fieldName}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            setOpen(false);
            onEnter();
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder="Task name — e.g. Vacuum & mop floor"
        aria-label="New task name"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className={cn("w-full bg-white", inputClass, error ? "border-danger" : "border-grey-300")}
      />
      {open && filtered.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-grey-200 bg-white py-1 shadow-lg">
          {filtered.map((s) => (
            <li key={s}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(s);
                  setOpen(false);
                  inputRef?.current?.focus();
                }}
                className="flex w-full items-center px-3 py-1.5 text-left text-sm text-on-surface hover:bg-grey-100"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Task composer: pick a floor & area, then quick-add tasks to that location ────────
type TaskLocation = { floorId: string; areaIds: string[]; areaGroupId?: string };
type NewTaskInput = AssignmentFormInput["groups"][number]["tasks"][number];

interface TaskComposerProps {
  siteId: string;
  floorOptions: SelectOption[];
  floorsLoading: boolean;
  initialLocation: TaskLocation;
  /** The floor can't be changed (scope view opened from a floor). */
  lockFloor?: boolean;
  /** Floor and area can't be changed (editing one area's tasks). */
  lockLocation?: boolean;
  usingProfiles: boolean;
  cleaners: Cleaner[];
  hasTasks: boolean;
  onAddTasks: (location: TaskLocation, tasks: NewTaskInput[]) => void;
  /** Every task in the form, for "Save as list". */
  getAllTasks: () => NewTaskInput[];
}

function TaskComposer({
  siteId,
  floorOptions,
  floorsLoading,
  initialLocation,
  lockFloor,
  lockLocation,
  usingProfiles,
  cleaners,
  hasTasks,
  onAddTasks,
  getAllTasks,
}: TaskComposerProps) {
  const { setValue } = useFormContext<AssignmentFormInput>();
  const [loc, setLoc] = useState<TaskLocation>(initialLocation);
  const [areaMultiMode, setAreaMultiMode] = useState(
    initialLocation.areaIds.length > 1 || !!initialLocation.areaGroupId,
  );
  const [locError, setLocError] = useState<string | null>(null);
  const floorId = loc.floorId;
  const currentAreaIds = loc.areaIds;
  const currentAreaGroupId = loc.areaGroupId;
  const areasQuery = useAreas(floorId || undefined);
  const areaGroupsQuery = useAreaGroups(floorId || undefined);
  const taskNameSuggestions = useTaskNameSuggestions();

  const [floorPromptOpen, setFloorPromptOpen] = useState(false);
  const [areaPromptOpen, setAreaPromptOpen] = useState(false);
  const createFloor = useCreateFloor();
  const createArea = useCreateArea();

  const [qName, setQName] = useState("");
  const [qDuration, setQDuration] = useState("");
  const [qDesc, setQDesc] = useState("");
  const [qError, setQError] = useState(false);
  // Quick-add time/description panel is collapsed by default (revealed via the chevron).
  const [quickExpanded, setQuickExpanded] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  // Saved task-list templates (save the current tasks / load a set in).
  const templatesQuery = useTaskTemplates();
  const saveTemplateMutation = useSaveTaskTemplate();
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateError, setTemplateError] = useState<string | null>(null);

  const areaOptions: SelectOption[] = useMemo(
    () => (areasQuery.data ?? []).map((a) => ({ value: a.id, label: a.name })),
    [areasQuery.data],
  );

  function setAreas(areaIds: string[], areaGroupId?: string) {
    setLoc((l) => ({ ...l, areaIds, areaGroupId }));
    if (areaIds.length > 0) setLocError(null);
  }

  // Area dropdown: a sentinel first option switches to multi-area badge selection.
  const AREA_MULTI = "__MULTI__";
  const AREA_SINGLE = "__SINGLE__";
  // In multi mode the dropdown offers only the mode switches — areas are chosen via the badges below,
  // so picking an area can never collapse the multi picker.
  const areaSelectOptions: SelectOption[] = useMemo(
    () =>
      areaMultiMode
        ? [
            { value: AREA_MULTI, label: "Multiple areas" },
            { value: AREA_SINGLE, label: "Single area" },
          ]
        : [{ value: AREA_MULTI, label: "Multiple areas" }, ...areaOptions],
    [areaMultiMode, areaOptions],
  );
  const areaSelectValue = areaMultiMode ? AREA_MULTI : (currentAreaIds[0] ?? null);

  function onAreaSelect(value: string | null) {
    if (value === AREA_MULTI) {
      // Start multi selection fresh — don't carry over a previously chosen single area.
      setAreaMultiMode(true);
      setAreas([]);
      return;
    }
    if (value === AREA_SINGLE) {
      setAreaMultiMode(false);
      setAreas([]);
      return;
    }
    setAreaMultiMode(false);
    setAreas(value ? [value] : []);
  }

  function toggleAreaBadge(areaId: string) {
    const next = currentAreaIds.includes(areaId)
      ? currentAreaIds.filter((id) => id !== areaId)
      : [...currentAreaIds, areaId];
    setAreas(next);
  }

  function toggleAreaGroup(group: { id: string; areas: Array<{ id: string }> }) {
    if (currentAreaGroupId === group.id) {
      const memberIds = new Set(group.areas.map((a) => a.id));
      setAreas(currentAreaIds.filter((id) => !memberIds.has(id)));
    } else {
      setAreas(group.areas.map((a) => a.id), group.id);
    }
  }

  /** New tasks need a floor and at least one area. */
  function requireLocation(): boolean {
    if (!loc.floorId) {
      setLocError("Select a floor first.");
      return false;
    }
    if (loc.areaIds.length === 0) {
      setLocError("Select an area (or several) for this task.");
      return false;
    }
    return true;
  }

  function addTask() {
    const name = qName.trim();
    if (name.length < 2) {
      setQError(true);
      nameRef.current?.focus();
      return;
    }
    if (!requireLocation()) return;
    const duration = qDuration ? parseInt(qDuration, 10) : undefined;
    onAddTasks(loc, [
      {
        name,
        durationMinutes: duration && duration > 0 ? duration : undefined,
        description: qDesc.trim(),
        criticalLevel: "LOW",
        cleanerIds: [],
        profileIds: usingProfiles ? cleaners.map((c) => c.id) : [],
        items: [],
        daysOfWeek: [],
        monthlyMode: "DAY_OF_MONTH",
      },
    ]);
    setQName("");
    setQDuration("");
    setQDesc("");
    setQError(false);
    nameRef.current?.focus();
  }

  function onQuickKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      addTask();
    }
  }

  /** Add every task from a saved template to the selected floor/area. */
  function loadTemplate(templateId: string) {
    const template = (templatesQuery.data ?? []).find((t) => t.id === templateId);
    if (!template || !requireLocation()) return;
    // Remember the template so the calendar can label this assignment by its name.
    setValue("templateName", template.name, { shouldValidate: false });
    onAddTasks(
      loc,
      template.tasks.map((t) => ({
        name: t.name,
        durationMinutes: t.durationMinutes && t.durationMinutes > 0 ? t.durationMinutes : undefined,
        description: t.description ?? "",
        criticalLevel: "LOW",
        cleanerIds: [],
        profileIds: usingProfiles ? cleaners.map((c) => c.id) : [],
        items: (t.items ?? []).map((it) => ({ itemId: it.itemId, quantity: it.quantity })),
        recurrenceType: t.recurrenceType ?? undefined,
        recurrenceInterval: t.recurrenceInterval ?? undefined,
        daysOfWeek: t.daysOfWeek ?? [],
        monthlyMode: t.monthlyMode ?? "DAY_OF_MONTH",
        dayOfMonth: t.dayOfMonth ?? undefined,
        weekOfMonth: t.weekOfMonth ?? undefined,
        monthlyWeekday: t.monthlyWeekday ?? undefined,
      })),
    );
  }

  /** Save every task in the form (with their items) as a reusable named template. */
  function saveAsTemplate() {
    const name = templateName.trim();
    if (name.length < 2) {
      setTemplateError("Enter a name (at least 2 characters)");
      return;
    }
    const groupTasks = getAllTasks();
    if (groupTasks.length === 0) {
      setTemplateError("Add at least one task before saving");
      return;
    }
    saveTemplateMutation.mutate(
      {
        input: {
          name,
          tasks: groupTasks.map((t) => ({
            name: t.name,
            ...(t.durationMinutes != null ? { durationMinutes: t.durationMinutes } : {}),
            ...(t.description?.trim() ? { description: t.description.trim() } : {}),
            items: (t.items ?? []).map((it) => ({ itemId: it.itemId, quantity: it.quantity })),
            ...(t.recurrenceType
              ? {
                  recurrenceType: t.recurrenceType,
                  recurrenceInterval: t.recurrenceInterval ?? 1,
                  daysOfWeek: t.daysOfWeek ?? [],
                  monthlyMode: t.monthlyMode ?? "DAY_OF_MONTH",
                  ...(t.dayOfMonth != null ? { dayOfMonth: t.dayOfMonth } : {}),
                  ...(t.weekOfMonth != null ? { weekOfMonth: t.weekOfMonth } : {}),
                  ...(t.monthlyWeekday ? { monthlyWeekday: t.monthlyWeekday } : {}),
                }
              : {}),
          })),
        },
      },
      {
        onSuccess: () => {
          setShowSaveTemplate(false);
          setTemplateName("");
          setTemplateError(null);
        },
        onError: (err) => setTemplateError(getErrorMessage(err)),
      },
    );
  }

  return (
    <div>
      {/* Floor + Area side by side, each with an add (+) button */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Floor */}
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <SearchableSelect
                label="Floor"
                options={floorOptions}
                value={floorId || null}
                onChange={(v) => {
                  setLoc({ floorId: v ?? "", areaIds: [], areaGroupId: undefined });
                  setAreaMultiMode(false);
                }}
                disabled={!siteId || lockFloor || lockLocation}
                loading={floorsLoading && !!siteId}
                placeholder={siteId ? "Select floor" : "Select a site first"}
                emptyMessage="No floors for this site"
              />
            </div>
            <button
              type="button"
              aria-label="Add a new floor"
              title="Add a new floor"
              disabled={!siteId || lockFloor || lockLocation}
              onClick={() => setFloorPromptOpen(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dashed border-primary text-ink transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>

          {/* Area */}
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <SearchableSelect
                label="Area"
                options={areaSelectOptions}
                value={areaSelectValue}
                onChange={onAreaSelect}
                disabled={!floorId || lockLocation}
                loading={areasQuery.isLoading && !!floorId}
                placeholder={floorId ? "Select area" : "Select a floor first"}
                emptyMessage="No areas yet — add one with +"
              />
            </div>
            <button
              type="button"
              aria-label="Add a new area"
              title="Add a new area"
              disabled={!floorId || lockLocation}
              onClick={() => setAreaPromptOpen(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dashed border-primary text-ink transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Multiple-areas picker — shown only when "Multiple areas" is chosen */}
        {areaMultiMode && floorId && !lockLocation && (
          <div className="rounded-xl border border-grey-200 bg-grey-50/60 p-3">
            <p className="mb-2 text-xs font-medium text-grey-500">
              Pick the areas for this task (a task is created in each).
            </p>
            {areasQuery.isLoading ? (
              <p className="text-sm text-grey-400">Loading areas…</p>
            ) : areaOptions.length === 0 ? (
              <p className="text-sm text-grey-500">No areas yet — add one with the + button.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {(areaGroupsQuery.data ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {(areaGroupsQuery.data ?? []).map((g) => {
                      const on = currentAreaGroupId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          title={g.areas.map((a) => a.name).join(", ")}
                          onClick={() => toggleAreaGroup(g)}
                          className={cn(
                            "flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                            on
                              ? "border-primary bg-primary text-white"
                              : "border-primary/40 text-ink hover:bg-primary/10",
                          )}
                        >
                          <Layers size={12} aria-hidden="true" />
                          {g.name}
                          <span className="opacity-80">({g.areas.length})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {areaOptions.map((o) => {
                    const on = currentAreaIds.includes(o.value);
                    return (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => toggleAreaBadge(o.value)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                          on
                            ? "border-primary bg-primary text-white"
                            : "border-grey-300 text-on-surface hover:bg-grey-100",
                        )}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
        {locError ? (
          <p className="text-xs text-danger">{locError}</p>
        ) : (
          <p className="text-[11px] text-grey-500">
            Each task is added to the floor and area selected here — change them any time to add tasks elsewhere.
          </p>
        )}
      </div>

      {/* Add floor / area prompts */}
      <NameFormModal
        open={floorPromptOpen}
        title="Add floor"
        description="New floor for this site."
        label="Floor name"
        submitLabel="Add floor"
        isPending={createFloor.isPending}
        error={createFloor.isError ? getErrorMessage(createFloor.error) : undefined}
        onSubmit={(name) => {
          if (!siteId) return;
          createFloor.mutate(
            { siteId, input: { name } },
            {
              onSuccess: (floor) => {
                setLoc({ floorId: floor.id, areaIds: [], areaGroupId: undefined });
                setAreaMultiMode(false);
                setFloorPromptOpen(false);
                createFloor.reset();
              },
            },
          );
        }}
        onClose={() => {
          setFloorPromptOpen(false);
          createFloor.reset();
        }}
      />
      <NameFormModal
        open={areaPromptOpen}
        title="Add area"
        description="New area for the selected floor."
        label="Area name"
        submitLabel="Add area"
        isPending={createArea.isPending}
        error={createArea.isError ? getErrorMessage(createArea.error) : undefined}
        onSubmit={(name) => {
          if (!floorId) return;
          createArea.mutate(
            { floorId, input: { name } },
            {
              onSuccess: (area) => {
                // Single mode: the new area becomes the sole selection; multi mode: add it.
                setAreas(areaMultiMode ? [...currentAreaIds, area.id] : [area.id]);
                setAreaPromptOpen(false);
                createArea.reset();
              },
            },
          );
        }}
        onClose={() => {
          setAreaPromptOpen(false);
          createArea.reset();
        }}
      />

      {/* Quick add — sits directly under floor/area so it never moves out of reach */}
      <div className="mt-4 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <TaskNameCombobox
              value={qName}
              onChange={(v) => {
                setQName(v);
                if (qError) setQError(false);
              }}
              onEnter={addTask}
              suggestions={taskNameSuggestions.data ?? []}
              error={qError}
              inputRef={nameRef}
            />
          </div>
          <button
            type="button"
            onClick={() => setQuickExpanded((v) => !v)}
            aria-expanded={quickExpanded}
            aria-label={quickExpanded ? "Hide time & description" : "Add time & description"}
            title={quickExpanded ? "Hide time & description" : "Add time & description"}
            className="flex h-[38px] w-9 shrink-0 items-center justify-center rounded-xl border border-grey-300 bg-white text-grey-500 transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronDown
              size={16}
              className={cn("transition-transform", !quickExpanded && "-rotate-90")}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={addTask}
            className="flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Plus size={15} aria-hidden="true" />
            Add
          </button>
        </div>
        {quickExpanded && (
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              type="number"
              min="5"
              step="5"
              value={qDuration}
              onChange={(e) => setQDuration(e.target.value)}
              onKeyDown={onQuickKeyDown}
              placeholder="Mins"
              aria-label="Estimated duration in minutes (optional)"
              className={cn("w-full bg-white sm:w-28", inputClass, "border-grey-300")}
            />
            <input
              type="text"
              value={qDesc}
              onChange={(e) => setQDesc(e.target.value)}
              onKeyDown={onQuickKeyDown}
              placeholder="Description (optional)"
              aria-label="Task description (optional)"
              className={cn("w-full flex-1 bg-white", inputClass, "border-grey-300")}
            />
          </div>
        )}
        <p className="mt-1.5 text-[11px] text-grey-500">
          Use the chevron to add time &amp; description. Press{" "}
          <kbd className="rounded bg-white px-1">Enter</kbd> to add and keep going.
        </p>
      </div>

      {/* Saved task lists — load a set in, or save the current one */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <LayoutList size={14} className="text-grey-500" aria-hidden="true" />
          <div className="w-60">
            <SearchableSelect
              options={(templatesQuery.data ?? []).map((t) => ({
                value: t.id,
                label: `${t.name} (${t.tasks.length} task${t.tasks.length === 1 ? "" : "s"})`,
              }))}
              value={null}
              onChange={(v) => {
                if (v) loadTemplate(v);
              }}
              disabled={(templatesQuery.data ?? []).length === 0}
              placeholder={
                (templatesQuery.data ?? []).length === 0
                  ? "No saved task lists"
                  : "Load a saved task list…"
              }
              searchPlaceholder="Search task lists…"
              emptyMessage="No task lists found"
            />
          </div>
        </div>
        {!showSaveTemplate ? (
          <button
            type="button"
            onClick={() => {
              setShowSaveTemplate(true);
              setTemplateError(null);
            }}
            disabled={!hasTasks}
            className="flex items-center gap-1.5 rounded-lg border border-primary/40 px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <BookmarkPlus size={14} aria-hidden="true" />
            Save as list
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={templateName}
              onChange={(e) => {
                setTemplateName(e.target.value);
                if (templateError) setTemplateError(null);
              }}
              placeholder="List name"
              aria-label="Task list name"
              className={cn(inputClass, "bg-white py-1.5 text-xs", templateError ? "border-danger" : "border-grey-300")}
            />
            <button
              type="button"
              onClick={saveAsTemplate}
              disabled={saveTemplateMutation.isPending}
              className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-primary-variant disabled:opacity-60"
            >
              {saveTemplateMutation.isPending ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSaveTemplate(false);
                setTemplateName("");
                setTemplateError(null);
              }}
              className="rounded-lg px-2 py-1.5 text-xs font-medium text-grey-500 transition-colors hover:bg-grey-100"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      {templateError && <p className="mt-1 text-[11px] text-danger">{templateError}</p>}
    </div>
  );
}

// ── Task rows of one location (floor + areas); every row shows its own location ─────────
interface GroupTaskRowsProps {
  groupIndex: number;
  /** Tasks listed before this location, so numbering runs across the whole list. */
  numberOffset: number;
  floorOptions: SelectOption[];
  assignPerTask: boolean;
  cleaners: Cleaner[];
  usingProfiles: boolean;
  lockTasks?: boolean;
  /** Expanded task-detail rows (by task field id), lifted so a re-mount doesn't collapse them. */
  expandedTasks: Set<string>;
  setExpandedTasks: React.Dispatch<React.SetStateAction<Set<string>>>;
}

function GroupTaskRows({
  groupIndex,
  numberOffset,
  floorOptions,
  assignPerTask,
  cleaners,
  usingProfiles,
  lockTasks,
  expandedTasks,
  setExpandedTasks,
}: GroupTaskRowsProps) {
  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<AssignmentFormInput>();
  const floorId = watch(`groups.${groupIndex}.floorId`);
  const areasQuery = useAreas(floorId || undefined);
  const { fields, remove } = useFieldArray({
    control,
    name: `groups.${groupIndex}.tasks`,
  });
  // Bumps a task's items editor open (row "Add items" button); the counter lets repeat clicks re-open.
  const [openItemsSignal, setOpenItemsSignal] = useState<{ id: string; n: number }>({ id: "", n: 0 });
  // Which task's recurrence popup is open (edited in a draft, committed on OK).
  const [recurEditIndex, setRecurEditIndex] = useState<number | null>(null);

  const groupErrors = errors.groups?.[groupIndex];
  const currentAreaIds: string[] = watch(`groups.${groupIndex}.areaIds`) ?? [];
  const floorLabel = floorOptions.find((o) => o.value === floorId)?.label;
  const selectedAreaLabels = currentAreaIds
    .map((id) => (areasQuery.data ?? []).find((a) => a.id === id)?.name)
    .filter((l): l is string => !!l);

  function toggleTaskExpanded(fieldId: string) {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(fieldId)) next.delete(fieldId);
      else next.add(fieldId);
      return next;
    });
  }

  function toggleTaskCleaner(taskIndex: number, cleanerId: string) {
    const field = usingProfiles
      ? (`groups.${groupIndex}.tasks.${taskIndex}.profileIds` as const)
      : (`groups.${groupIndex}.tasks.${taskIndex}.cleanerIds` as const);
    const current = watch(field) ?? [];
    const next = current.includes(cleanerId)
      ? current.filter((c) => c !== cleanerId)
      : [...current, cleanerId];
    setValue(field, next, { shouldValidate: true });
  }

  return (
    <>
      {fields.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {fields.map((field, taskIndex) => {
            const task = watch(`groups.${groupIndex}.tasks.${taskIndex}`);
            const selected = (usingProfiles ? task?.profileIds : task?.cleanerIds) ?? [];
            const taskCleanerError =
              groupErrors?.tasks?.[taskIndex]?.cleanerIds?.message ??
              groupErrors?.tasks?.[taskIndex]?.profileIds?.message;
            const recurrenceSummary = summarizeRecurrence({
              recurrenceType: task?.recurrenceType,
              recurrenceInterval: task?.recurrenceInterval,
              daysOfWeek: task?.daysOfWeek ?? [],
              monthlyMode: task?.monthlyMode ?? "DAY_OF_MONTH",
              dayOfMonth: task?.dayOfMonth,
              weekOfMonth: task?.weekOfMonth,
              monthlyWeekday: task?.monthlyWeekday,
            });
            return (
              <li
                key={field.id}
                className="rounded-xl border border-grey-200 bg-white px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-[11px] font-semibold text-ink">
                    {numberOffset + taskIndex + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-on-surface" title={task?.name}>
                    {task?.name}
                  </span>
                  {/* Priority flag — always visible next to the name. */}
                  <CriticalTaskEditor
                    groupIndex={groupIndex}
                    taskIndex={taskIndex}
                    variant="flag"
                    onLevelChange={(lvl) => {
                      // Reveal the HIGH note/photo panel by expanding the row.
                      if (lvl === "HIGH") setExpandedTasks((prev) => new Set(prev).add(field.id));
                    }}
                  />
                  {/* Add items — opens the detail panel and the add-item input. */}
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedTasks((prev) => new Set(prev).add(field.id));
                      setOpenItemsSignal((prev) => ({
                        id: field.id,
                        n: prev.id === field.id ? prev.n + 1 : 1,
                      }));
                    }}
                    title="Add items"
                    aria-label={`Add items to ${task?.name}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-grey-500 transition-colors hover:bg-primary/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Package size={14} aria-hidden="true" />
                  </button>
                  {/* Expand to view/edit time, description and items. */}
                  <button
                    type="button"
                    onClick={() => toggleTaskExpanded(field.id)}
                    aria-expanded={expandedTasks.has(field.id)}
                    aria-label={expandedTasks.has(field.id) ? "Hide task details" : "Show task details"}
                    title={expandedTasks.has(field.id) ? "Hide details" : "Show details"}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-grey-500 transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <ChevronDown
                      size={14}
                      className={cn("transition-transform", !expandedTasks.has(field.id) && "-rotate-90")}
                      aria-hidden="true"
                    />
                  </button>
                  {/* Per-task schedule opens a popup with OK/Cancel; always editable. */}
                  <button
                    type="button"
                    onClick={() => setRecurEditIndex(taskIndex)}
                    title="Edit task schedule"
                    className={cn(
                      "flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      recurrenceSummary
                        ? "bg-primary/10 text-ink hover:bg-primary/20"
                        : "text-grey-500 hover:bg-grey-100",
                    )}
                  >
                    <Repeat size={11} aria-hidden="true" />
                    {recurrenceSummary ?? "Schedule"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete task ${task?.name}`}
                    title="Delete task"
                    onClick={() => remove(taskIndex)}
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-grey-500 transition-colors hover:bg-red-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      lockTasks && "hidden",
                    )}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>

                {/* The task's location: floor name + area badges. */}
                {(floorLabel || selectedAreaLabels.length > 0) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-7">
                    {floorLabel && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-ink">
                        <MapPin size={11} aria-hidden="true" />
                        {floorLabel}
                      </span>
                    )}
                    {selectedAreaLabels.map((label) => (
                      <span
                        key={label}
                        className="rounded-full border border-grey-300 px-2 py-0.5 text-[11px] font-medium text-on-surface"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}

                {expandedTasks.has(field.id) && (
                  <>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-7 text-xs text-grey-500">
                      <span className="inline-flex items-center gap-1 rounded-md bg-grey-100 px-1.5 py-0.5 font-medium">
                        <Clock size={11} aria-hidden="true" />
                        {formatDuration(task?.durationMinutes ?? undefined)}
                      </span>
                      {task?.description && <span>{task.description}</span>}
                    </div>

                    {/* HIGH priority note/photos — collapsing the row closes them. */}
                    <CriticalTaskEditor groupIndex={groupIndex} taskIndex={taskIndex} variant="details" />

                    {assignPerTask && (
                      <div className="mt-2 pl-7">
                        {cleaners.length === 0 ? (
                          <p className="text-[11px] text-grey-500">No cleaners on this site.</p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {cleaners.map((cleaner) => {
                              const isSelected = selected.includes(cleaner.id);
                              return (
                                <button
                                  key={cleaner.id}
                                  type="button"
                                  onClick={() => toggleTaskCleaner(taskIndex, cleaner.id)}
                                  aria-pressed={isSelected}
                                  className={cn(
                                    "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                                    isSelected
                                      ? "border-primary bg-primary text-white"
                                      : "border-grey-300 bg-white text-on-surface hover:border-primary",
                                  )}
                                >
                                  {isSelected && <Check size={10} aria-hidden="true" />}
                                  {cleanerName(cleaner)}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {taskCleanerError && (
                          <p className="mt-1 text-[11px] text-danger">{taskCleanerError}</p>
                        )}
                      </div>
                    )}

                    <TaskItemsEditor
                      groupIndex={groupIndex}
                      taskIndex={taskIndex}
                      openSignal={openItemsSignal.id === field.id ? openItemsSignal.n : 0}
                    />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      {groupErrors?.tasks?.message && (
        <p className="mt-2 text-xs text-danger">{groupErrors.tasks.message}</p>
      )}

      {recurEditIndex != null && (() => {
        const idx = recurEditIndex;
        const t = watch(`groups.${groupIndex}.tasks.${idx}`);
        const base = `groups.${groupIndex}.tasks.${idx}` as const;
        return (
          <RecurrenceDialog
            taskName={t?.name}
            initialValue={{
              recurrenceType: t?.recurrenceType,
              recurrenceInterval: t?.recurrenceInterval,
              daysOfWeek: t?.daysOfWeek ?? [],
              monthlyMode: t?.monthlyMode ?? "DAY_OF_MONTH",
              dayOfMonth: t?.dayOfMonth,
              weekOfMonth: t?.weekOfMonth,
              monthlyWeekday: t?.monthlyWeekday,
            }}
            onClose={() => setRecurEditIndex(null)}
            onSave={(r) => {
              setValue(`${base}.recurrenceType`, r.recurrenceType, { shouldDirty: true });
              setValue(`${base}.recurrenceInterval`, r.recurrenceInterval);
              setValue(`${base}.daysOfWeek`, r.daysOfWeek);
              setValue(`${base}.monthlyMode`, r.monthlyMode);
              setValue(`${base}.dayOfMonth`, r.dayOfMonth);
              setValue(`${base}.weekOfMonth`, r.weekOfMonth);
              setValue(`${base}.monthlyWeekday`, r.monthlyWeekday);
              setRecurEditIndex(null);
            }}
          />
        );
      })()}
    </>
  );
}

// ── Modal ───────────────────────────────────────────────────────────────────────

export function NewAssignmentModal({
  open,
  onClose,
  onCreated,
  defaultDate,
  defaultTime = "",
  defaultSiteId,
  defaultFloorId,
  lockFloor,
  defaultAreaId,
  defaultAreaIds,
  defaultAreaGroupId,
  defaultTaskName,
  scopeMode,
  scopeWeekday,
  sourceTask,
  editAssignmentId,
  editData,
  editTaskId,
  editAreaId,
  onSubmitOverride,
  overrideSubmitting,
  hideSchedule,
  loadedDraft,
  workOrderMode,
}: NewAssignmentModalProps) {
  const [cleanerSearch, setCleanerSearch] = useState("");
  const [activeDraftId, setActiveDraftId] = useState<string | undefined>();
  const [showClosePrompt, setShowClosePrompt] = useState(false);

  // Pending HIGH-task reference photos, keyed by each task's client-only refPhotoKey.
  const referencePhotosRef = useRef<Map<string, File[]>>(new Map());
  const [, forcePhotoRerender] = useState(0);
  const referencePhotosApi = useMemo(
    () => ({
      get: (key: string) => referencePhotosRef.current.get(key) ?? [],
      set: (key: string, files: File[]) => {
        if (files.length === 0) referencePhotosRef.current.delete(key);
        else referencePhotosRef.current.set(key, files);
        forcePhotoRerender((v) => v + 1);
      },
    }),
    [],
  );

  const sitesQuery = useSites();
  const createMutation = useCreateAssignment();
  const updateMutation = useUpdateAssignment();
  const saveDraftMutation = useSaveDraft();
  const deleteDraftMutation = useDeleteDraft();
  // Task-row "+": load the source task's assignment so its details/recurrence can seed the form.
  const sourceAssignmentQuery = useAssignment(open && sourceTask ? sourceTask.assignmentId : undefined);

  const methods = useForm<AssignmentFormInput>({
    resolver: zodResolver(AssignmentFormSchema),
    defaultValues: buildDefaults({ defaultDate, defaultTime, defaultSiteId, defaultFloorId, defaultAreaId, defaultAreaIds, defaultAreaGroupId, defaultTaskName, scopeMode, scopeWeekday, workOrderMode }),
  });
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    reset,
    clearErrors,
    formState: { errors, isDirty },
  } = methods;

  const { fields: groupFields, append: appendGroup, remove: removeGroup } = useFieldArray({
    control,
    name: "groups",
  });
  // Expanded task-detail rows (by task field id), held here so form updates don't collapse them.
  const [expandedTaskIds, setExpandedTaskIds] = useState<Set<string>>(new Set());

  // Single-task edit: the group index that holds the task being edited.
  // Area edit: the group index for the area whose tasks are being edited.
  const singleGroupIndex =
    editTaskId && editData
      ? editData.groups.findIndex((g) => g.tasks.some((t) => t.id === editTaskId))
      : editAreaId && editData
        ? editData.groups.findIndex((g) => g.areaIds.includes(editAreaId))
        : -1;
  // Show only one floor/area group (task or area edit), hiding the rest but keeping them in state.
  const restrictGroups = !!editTaskId || !!editAreaId;

  const workType = watch("workType");
  const siteId = watch("siteId");
  const startTime = watch("startTime");
  const formDate = watch("date");
  const groups = watch("groups");
  const selectedCleanerIds = watch("cleanerIds");
  const selectedProfileIds = watch("profileIds");
  const selectedSupervisors = watch("supervisorIds");
  const selectedOutsourceCleaners = watch("outsourceCleanerProfileIds");
  const selectedOutsourceSupervisors = watch("outsourceSupervisorProfileIds");
  const assignPerTask = watch("assignPerTask");
  const recurrenceType = watch("recurrenceType");
  const monthlyMode = watch("monthlyMode");
  const otherRepeatWorkingDays = watch("otherRepeatWorkingDays");
  const otherUseRecurrence = watch("otherUseRecurrence");
  const generalUseRecurrence = watch("generalUseRecurrence");

  const showWorkingDays =
    (workType === "GENERAL_TASK" && !generalUseRecurrence) ||
    (workType === "OTHER" && otherRepeatWorkingDays);
  const showRecurrence =
    workType === "PERIODICAL_TASK" ||
    (workType === "OTHER" && otherUseRecurrence) ||
    (workType === "GENERAL_TASK" && generalUseRecurrence);

  // Scope-view constraints (set by the "+" cell that opened this modal).
  const scopeOneOff = scopeMode === "ONE_OFF";
  const scopeDayWeekly = scopeMode === "DAY_WEEKLY";
  const scopeInherit = scopeMode === "TASK_INHERIT";
  const scopeLocked = scopeOneOff || scopeDayWeekly;
  // Day-view adds schedule by weekday + recurrence, so the anchor date is hidden.
  const hideDate = scopeDayWeekly || scopeInherit;
  const sourceLoading = !!sourceTask && sourceAssignmentQuery.isLoading;
  // Task-row add: we're just re-adding one existing task, so the location/task/template/items
  // editors are hidden in favour of a read-only summary of the loaded task.
  const seededFromTask = !!sourceTask;
  const seedTask = seededFromTask
    ? sourceAssignmentQuery.data?.tasks.find((t) => t.id === sourceTask!.taskId)
    : undefined;
  const scopeWeekdayLabel = scopeWeekday
    ? scopeWeekday.charAt(0) + scopeWeekday.slice(1).toLowerCase()
    : "";
  // Day-view add allows weekly/monthly repetition only — never daily.
  const recurrenceTypeOptions = (Object.keys(RECURRENCE_TYPE_LABELS) as RecurrenceType[]).filter(
    (r) => !(scopeDayWeekly && r === "DAILY"),
  );

  const floorsQuery = useFloors(siteId || undefined);
  // Only cleaners assigned to the selected site can be picked.
  const cleanersQuery = useSiteCleaners(siteId || undefined);
  // Cleaner slots (profiles) for the selected site — the preferred way to assign.
  const profilesQuery = useSiteCleanerProfiles(siteId || undefined);
  // Only supervisors assigned to the selected site can be picked.
  const supervisorsQuery = useSiteSupervisors(siteId || undefined);
  // The site's outsource project (if any) — its cleaner/supervisor slots become selectable too.
  const outsourceQuery = useSiteOutsourceProject(siteId || undefined);
  const outsourceProject = outsourceQuery.project;
  const hasOutsource = !!outsourceProject;

  const selectedSite = useMemo(
    () => (sitesQuery.data ?? []).find((s) => s.id === siteId),
    [sitesQuery.data, siteId],
  );

  // Outside the work order flow, work order sites aren't offered: they only take their work orders' tasks.
  const siteOptions: SelectOption[] = useMemo(
    () =>
      (sitesQuery.data ?? [])
        .filter((s) => !!workOrderMode || !isWorkOrderOnlySite(s) || s.id === siteId)
        .map((s) => ({ value: s.id, label: s.name })),
    [sitesQuery.data, workOrderMode, siteId],
  );
  const floorOptions: SelectOption[] = useMemo(
    () => (floorsQuery.data ?? []).map((f) => ({ value: f.id, label: f.name })),
    [floorsQuery.data],
  );

  // The composer starts on the location the modal was opened for (scope cell, edited area, draft/edit).
  const composerInitialLocation = useMemo(() => {
    const seededGroups = (editData?.groups ??
      (loadedDraft?.payload as Partial<AssignmentFormInput> | undefined)?.groups) as
      | AssignmentFormInput["groups"]
      | undefined;
    const g = seededGroups?.[singleGroupIndex >= 0 ? singleGroupIndex : 0];
    if (g) return { floorId: g.floorId ?? "", areaIds: g.areaIds ?? [], areaGroupId: g.areaGroupId };
    return {
      floorId: defaultFloorId ?? "",
      areaIds: defaultAreaIds && defaultAreaIds.length > 0 ? defaultAreaIds : defaultAreaId ? [defaultAreaId] : [],
      areaGroupId: defaultAreaGroupId,
    };
  }, [editData, loadedDraft, singleGroupIndex, defaultFloorId, defaultAreaIds, defaultAreaId, defaultAreaGroupId]);
  const composerKey = `${open}|${siteId}|${editAssignmentId ?? ""}|${loadedDraft?.id ?? ""}|${!!editData}`;

  /** Adds tasks under a floor/area: into the location that already has those areas, else a new one. */
  const addTasksAt = useCallback(
    (loc: { floorId: string; areaIds: string[]; areaGroupId?: string }, tasks: AssignmentFormInput["groups"][number]["tasks"]) => {
      const all = getValues("groups") ?? [];
      const sameAreas = (a: string[]) => a.length === loc.areaIds.length && a.every((id) => loc.areaIds.includes(id));
      let i = all.findIndex(
        (g) => g.floorId === loc.floorId && sameAreas(g.areaIds ?? []) && (g.areaGroupId ?? undefined) === loc.areaGroupId,
      );
      if (i < 0) i = all.findIndex((g) => (g.tasks?.length ?? 0) === 0);
      // Errors from an earlier save attempt no longer apply; saving checks everything again.
      clearErrors("groups");
      if (i < 0) {
        appendGroup({ ...emptyGroup(loc.floorId, "", "", loc.areaIds, loc.areaGroupId), tasks }, { shouldFocus: false });
        return;
      }
      setValue(`groups.${i}.floorId`, loc.floorId);
      setValue(`groups.${i}.areaIds`, loc.areaIds);
      setValue(`groups.${i}.areaGroupId`, loc.areaGroupId);
      setValue(`groups.${i}.tasks`, [...(all[i].tasks ?? []), ...tasks], { shouldDirty: true });
    },
    [getValues, setValue, appendGroup, clearErrors],
  );

  // A location whose last task was deleted is dropped (one empty location is kept as the base).
  useEffect(() => {
    if (restrictGroups) return;
    const list = groups ?? [];
    const empty = list.flatMap((g, i) => ((g.tasks?.length ?? 0) === 0 ? [i] : []));
    if (empty.length > 0 && list.length > empty.length) removeGroup(empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(groups ?? []), restrictGroups, removeGroup]);
  const workTypeOptions: SelectOption[] = useMemo(
    () =>
      (Object.keys(WORK_TYPE_LABELS) as WorkType[])
        // Work orders are created from the Work Orders tab, not the New Assignment type list.
        .filter((t) => t !== "WORK_ORDER")
        .map((t) => ({
          value: t,
          label: WORK_TYPE_LABELS[t],
        })),
    [],
  );

  // Tasks are written into a location in place, so the watched array can keep its reference.
  const groupsSignature = JSON.stringify(groups ?? []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allTasks = useMemo(() => allTasksOf({ groups: groups ?? [] }), [groupsSignature]);
  const totalTasks = allTasks.length;
  // Each task is created once per selected area, back to back (matches the backend slotting).
  const taskDurations = useMemo(
    () =>
      (groups ?? []).flatMap((g) =>
        g.tasks.flatMap((t) =>
          (g.areaIds?.length ? g.areaIds : [null]).map(() => t.durationMinutes ?? DEFAULT_TASK_DURATION_MINUTES),
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groupsSignature],
  );
  const generalWindow = useMemo(
    () => (workType === "GENERAL_TASK" && formDate ? generalWindowFor(selectedSite, formDate) : null),
    [workType, formDate, selectedSite],
  );
  const taskSlots = useMemo(
    () => computeTaskSlots(startTime, taskDurations, generalWindow),
    [startTime, taskDurations, generalWindow],
  );
  const expectedEndTime = taskSlots.slots.length > 0 ? taskSlots.slots[taskSlots.slots.length - 1].end : null;

  // Cleaner slots (profiles) are the preferred selection unit. Each slot is
  // adapted into a Cleaner-shaped option so it reuses the existing selection UI.
  // In work-order mode the source is the work order's own cleaner slots.
  const siteProfiles = useMemo(
    () => [...(profilesQuery.data ?? [])].sort((a, b) => a.profileIndex - b.profileIndex),
    [profilesQuery.data],
  );
  const usingProfiles = workOrderMode ? true : siteProfiles.length > 0;
  const cleanerField = usingProfiles ? ("profileIds" as const) : ("cleanerIds" as const);
  const selectedCleaners = usingProfiles ? selectedProfileIds : selectedCleanerIds;

  const cleaners: Cleaner[] = useMemo(() => {
    if (workOrderMode) {
      return workOrderMode.cleanerProfiles.map(
        (p) =>
          ({
            id: p.id,
            firstName: p.label,
            lastName: p.cleanerName ? `· ${p.cleanerName}` : "· Unassigned",
          }) as Cleaner,
      );
    }
    if (usingProfiles) {
      return siteProfiles.map(
        (p) =>
          ({
            id: p.id,
            firstName: p.label || `Cleaner ${p.profileIndex}`,
            lastName: p.cleanerName ? `· ${p.cleanerName}` : "· Unassigned",
          }) as Cleaner,
      );
    }
    return cleanersQuery.data ?? [];
  }, [workOrderMode, usingProfiles, siteProfiles, cleanersQuery.data]);

  const cleanersLoading = workOrderMode
    ? false
    : usingProfiles
      ? profilesQuery.isLoading
      : cleanersQuery.isLoading;

  // Outsource cleaner/supervisor slots of the site's outsource project (empty slots included —
  // pick a slot now and assign its cleaner later, exactly like in-house profiles).
  const outsourceCleaners = useMemo(
    () =>
      (outsourceProject?.cleanerProfiles ?? []).map((p) => ({
        id: p.id,
        label: p.label,
        assignee: p.cleanerName ?? null,
      })),
    [outsourceProject],
  );
  const outsourceSupervisors = useMemo(
    () =>
      (outsourceProject?.supervisorProfiles ?? []).map((p) => ({
        id: p.id,
        label: p.label,
        assignee: p.supervisorName ?? null,
      })),
    [outsourceProject],
  );
  const filteredCleaners = cleaners.filter((c) =>
    cleanerName(c).toLowerCase().includes(cleanerSearch.toLowerCase()),
  );
  const allFilteredSelected =
    filteredCleaners.length > 0 && filteredCleaners.every((c) => selectedCleaners?.includes(c.id));

  // Default: every slot is responsible unless the user deselects one (Select All by default).
  const didDefaultProfiles = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (workOrderMode) return; // work-order slots are pre-selected in buildDefaults
    if (!siteId || profilesQuery.isLoading || outsourceQuery.isLoading) return;
    if (sourceTask) return; // seeded tasks pick their default in the seed effect below
    if (didDefaultProfiles.current === siteId) return;
    didDefaultProfiles.current = siteId;
    // When the site is outsourced, nothing is pre-selected — the user picks in-house and/or outsource.
    if (hasOutsource) return;
    if (siteProfiles.length > 0 && (getValues("profileIds") ?? []).length === 0) {
      setValue("profileIds", siteProfiles.map((p) => p.id), { shouldValidate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, profilesQuery.isLoading, profilesQuery.data, outsourceQuery.isLoading]);
  const supervisors = supervisorsQuery.data ?? [];
  // Default supervisor selection to the site's assigned supervisors once they load.
  const didDefaultSupervisors = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (workOrderMode) return; // work-order supervisor slots are attached via the payload
    if (!siteId || supervisorsQuery.isLoading || outsourceQuery.isLoading) return;
    if (sourceTask) return; // seeded from a task — keep its own supervisors
    // Only auto-select once per site, and only when nothing is chosen yet.
    if (didDefaultSupervisors.current === siteId) return;
    didDefaultSupervisors.current = siteId;
    if (hasOutsource) return; // outsourced sites start with nothing pre-selected
    if ((getValues("supervisorIds") ?? []).length === 0) {
      setValue("supervisorIds", supervisors.map((s) => s.id), { shouldValidate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, supervisorsQuery.isLoading, supervisorsQuery.data, outsourceQuery.isLoading]);

  // Pre-fill the General start time for the chosen day: after that day's last General task,
  // else the day's General window start, else 07:00.
  const lastAutoStartTime = useRef<string | null>(null);
  const dayOccurrencesQuery = useOccurrences(
    workType === "GENERAL_TASK" && siteId && formDate && !editData
      ? { from: formDate, to: formDate, siteId }
      : undefined,
  );
  useEffect(() => {
    if (workType !== "GENERAL_TASK" || !selectedSite || !formDate) return;
    if (editData || sourceTask || loadedDraft) return;
    const computed = defaultGeneralStartTime(selectedSite, formDate, dayOccurrencesQuery.data ?? []);
    const current = getValues("startTime") ?? "";
    // Only replace a value the user hasn't chosen themselves (empty or a prior auto value).
    if (current === "" || current === lastAutoStartTime.current) {
      lastAutoStartTime.current = computed;
      setValue("startTime", computed, { shouldValidate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workType, selectedSite, formDate, dayOccurrencesQuery.data]);

  useEffect(() => {
    if (open) {
      if (editData) {
        reset(editData);
        setActiveDraftId(undefined);
      } else if (loadedDraft?.payload) {
        // Merge over defaults so any newly-added form fields are still present.
        const base = buildDefaults({});
        reset({ ...base, ...(loadedDraft.payload as Partial<AssignmentFormInput>) } as AssignmentFormInput);
        setActiveDraftId(loadedDraft.id);
      } else if (sourceTask) {
        // Seeded from an existing task — the form is filled by the source-task effect
        // once its assignment loads; keep a blank base until then.
        setActiveDraftId(undefined);
      } else {
        reset(buildDefaults({ defaultDate, defaultTime, defaultSiteId, defaultFloorId, defaultAreaId, defaultAreaIds, defaultAreaGroupId, defaultTaskName, scopeMode, scopeWeekday, workOrderMode }));
        setActiveDraftId(undefined);
      }
      setCleanerSearch("");
      setShowClosePrompt(false);
      createMutation.reset();
      updateMutation.reset();
      saveDraftMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultDate, defaultTime, defaultSiteId, defaultFloorId, defaultAreaId, defaultTaskName, scopeMode, scopeWeekday, sourceTask, editData, loadedDraft, reset]);

  // Seed the form from the source task once its assignment has loaded (task-row "+").
  const didSeedSource = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !sourceTask) {
      didSeedSource.current = null;
      return;
    }
    const assignment = sourceAssignmentQuery.data;
    if (!assignment) return;
    // Wait for the site's slots/cleaners/supervisors so stale assignees can be dropped.
    if (profilesQuery.isLoading || cleanersQuery.isLoading || supervisorsQuery.isLoading) return;
    const key = `${sourceTask.taskId}:${scopeMode ?? ""}`;
    if (didSeedSource.current === key) return;
    const seeded = taskToCreateFormInput(assignment, sourceTask.taskId, {
      oneOff: scopeMode === "ONE_OFF",
      date: defaultDate ? formatDateForInput(defaultDate) : "",
    });
    if (!seeded) return;
    didSeedSource.current = key;

    // Drop any slot/cleaner/supervisor that no longer belongs to the site (e.g. a cleaner
    // that has since been removed) so the create call doesn't fail validation. In work-order
    // mode the valid slots are the work order's own profiles, not the site's.
    const woProfileIds = workOrderMode ? workOrderMode.cleanerProfiles.map((p) => p.id) : [];
    const validProfiles = new Set(workOrderMode ? woProfileIds : siteProfiles.map((p) => p.id));
    const validCleaners = new Set((cleanersQuery.data ?? []).map((c) => c.id));
    const validSupers = new Set((supervisorsQuery.data ?? []).map((s) => s.id));
    const cleaned: AssignmentFormInput = {
      ...seeded,
      profileIds: seeded.profileIds.filter((id) => validProfiles.has(id)),
      cleanerIds: seeded.cleanerIds.filter((id) => validCleaners.has(id)),
      supervisorIds: seeded.supervisorIds.filter((id) => validSupers.has(id)),
      groups: seeded.groups.map((g) => ({
        ...g,
        tasks: g.tasks.map((t) => ({
          ...t,
          profileIds: (t.profileIds ?? []).filter((id) => validProfiles.has(id)),
          cleanerIds: (t.cleanerIds ?? []).filter((id) => validCleaners.has(id)),
        })),
      })),
    };
    // A work-order add must keep the work order's own config, and every work order slot is
    // pre-selected by default (assign real cleaners/supervisors to the slots later).
    if (workOrderMode) {
      cleaned.workType = "WORK_ORDER";
      cleaned.workOrderId = workOrderMode.workOrderId;
      cleaned.poId = workOrderMode.poId;
      cleaned.siteId = workOrderMode.siteId;
      cleaned.cleanerIds = [];
      cleaned.supervisorIds = [];
      cleaned.profileIds = woProfileIds;
      cleaned.workOrderSupervisorProfileIds = workOrderMode.supervisorProfileIds;
      cleaned.groups = cleaned.groups.map((g) => ({
        ...g,
        tasks: g.tasks.map((t) => ({ ...t, cleanerIds: [], profileIds: woProfileIds })),
      }));
    }
    reset(cleaned);
    // Every slot is selected by default so people can be assigned to them later. Outsourced
    // sites start empty (the user chooses in-house and/or outsource slots explicitly).
    if (workOrderMode) {
      // Work order slots are already pre-selected above.
    } else if (!hasOutsource) {
      if (siteProfiles.length > 0) {
        setValue("profileIds", siteProfiles.map((p) => p.id), { shouldValidate: false });
      }
      const allSupers = (supervisorsQuery.data ?? []).map((s) => s.id);
      if (allSupers.length > 0) {
        setValue("supervisorIds", allSupers, { shouldValidate: false });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    open,
    sourceTask,
    sourceAssignmentQuery.data,
    scopeMode,
    defaultDate,
    reset,
    siteProfiles,
    cleanersQuery.data,
    cleanersQuery.isLoading,
    supervisorsQuery.data,
    supervisorsQuery.isLoading,
    profilesQuery.isLoading,
  ]);

  // Close directly when there's nothing to lose; otherwise offer to save a draft.
  const handleClose = useCallback(() => {
    if (isDirty && !createMutation.isPending && !saveDraftMutation.isPending) {
      setShowClosePrompt(true);
      return;
    }
    onClose();
  }, [isDirty, createMutation.isPending, saveDraftMutation.isPending, onClose]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") handleClose();
    }
    if (open) document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  function draftTitle(values: AssignmentFormInput): string {
    const site = (sitesQuery.data ?? []).find((s) => s.id === values.siteId);
    const count = allTasksOf({ groups: values.groups ?? [] }).length;
    return [
      WORK_TYPE_LABELS[values.workType],
      site?.name ?? "No site",
      `${count} task${count === 1 ? "" : "s"}`,
    ].join(" · ");
  }

  function saveDraftNow(closeAfter: boolean) {
    const values = getValues();
    saveDraftMutation.mutate(
      {
        id: activeDraftId,
        input: {
          title: draftTitle(values),
          siteId: values.siteId || undefined,
          payload: values,
        },
      },
      {
        onSuccess: (saved) => {
          setActiveDraftId(saved.id);
          if (closeAfter) {
            setShowClosePrompt(false);
            onClose();
          }
        },
      },
    );
  }

  function handleFormSubmit(data: AssignmentFormInput) {
    if (onSubmitOverride) {
      onSubmitOverride(data);
      return;
    }
    if (editAssignmentId) {
      updateMutation.mutate(
        { id: editAssignmentId, input: data },
        {
          onSuccess: async (updated) => {
            await uploadPendingReferencePhotos(data, updated);
            onCreated?.();
            onClose();
          },
        },
      );
      return;
    }
    createMutation.mutate(data, {
      onSuccess: async (created) => {
        // Upload any pending reference photos for HIGH tasks to each created (per-area) copy.
        await uploadPendingReferencePhotos(data, created);
        // A draft that has become a real assignment no longer needs to linger.
        if (activeDraftId) deleteDraftMutation.mutate(activeDraftId);
        onCreated?.();
        onClose();
      },
    });
  }

  /** After create, match HIGH form tasks (by name + area) to created tasks and upload their photos. */
  async function uploadPendingReferencePhotos(
    form: AssignmentFormInput,
    created: { tasks: Array<{ id: string; name: string; areaId: string; criticalLevel?: string | null }> },
  ) {
    const map = referencePhotosRef.current;
    if (map.size === 0) return;
    const uploads: Promise<unknown>[] = [];
    for (const group of form.groups) {
      for (const task of group.tasks) {
        if (task.criticalLevel !== "HIGH" || !task.refPhotoKey) continue;
        const files = map.get(task.refPhotoKey);
        if (!files || files.length === 0) continue;
        const targets = created.tasks.filter(
          (ct) =>
            ct.name === task.name.trim() &&
            ct.criticalLevel === "HIGH" &&
            group.areaIds.includes(ct.areaId),
        );
        for (const ct of targets) uploads.push(uploadTaskReferencePhotos(ct.id, files));
      }
    }
    await Promise.allSettled(uploads);
    map.clear();
  }

  /** Copy the assignment-level recurrence into every task's own rule (override all). */
  function applyRecurrenceToAllTasks() {
    const values = getValues();
    values.groups.forEach((group, gi) => {
      group.tasks.forEach((_task, ti) => {
        const base = `groups.${gi}.tasks.${ti}` as const;
        setValue(`${base}.recurrenceType`, values.recurrenceType, { shouldDirty: true });
        setValue(`${base}.recurrenceInterval`, values.recurrenceCount);
        setValue(`${base}.daysOfWeek`, values.daysOfWeek ?? []);
        setValue(`${base}.monthlyMode`, values.monthlyMode);
        setValue(`${base}.dayOfMonth`, values.dayOfMonth);
        setValue(`${base}.weekOfMonth`, values.weekOfMonth);
        setValue(`${base}.monthlyWeekday`, values.monthlyWeekday);
      });
    });
  }

  function toggleCleaner(id: string) {
    const current = selectedCleaners ?? [];
    if (current.includes(id)) {
      setValue(cleanerField, current.filter((c) => c !== id), { shouldValidate: true });
    } else {
      setValue(cleanerField, [...current, id], { shouldValidate: true });
    }
  }

  function toggleSupervisor(id: string) {
    const current = selectedSupervisors ?? [];
    if (current.includes(id)) {
      setValue("supervisorIds", current.filter((s) => s !== id), { shouldValidate: true });
    } else {
      setValue("supervisorIds", [...current, id], { shouldValidate: true });
    }
  }

  function toggleOutsourceCleaner(id: string) {
    const current = selectedOutsourceCleaners ?? [];
    setValue(
      "outsourceCleanerProfileIds",
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
      { shouldValidate: false },
    );
  }

  function toggleOutsourceSupervisor(id: string) {
    const current = selectedOutsourceSupervisors ?? [];
    setValue(
      "outsourceSupervisorProfileIds",
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id],
      { shouldValidate: false },
    );
  }

  function toggleSelectAll() {
    const allIds = filteredCleaners.map((c) => c.id);
    const allSelected = allIds.every((id) => selectedCleaners?.includes(id));
    if (allSelected) {
      setValue(cleanerField, (selectedCleaners ?? []).filter((id) => !allIds.includes(id)), {
        shouldValidate: true,
      });
    } else {
      const merged = Array.from(new Set([...(selectedCleaners ?? []), ...allIds]));
      setValue(cleanerField, merged, { shouldValidate: true });
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 id="modal-title" className="text-lg font-medium text-ink">
            {workOrderMode ? "Add Tasks — Work Order" : "Create New Assignment"}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-grey-500 transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <FormProvider {...methods}>
          <ReferencePhotosContext.Provider value={referencePhotosApi}>
          <form onSubmit={handleSubmit(handleFormSubmit)}>
            <div className="max-h-[72vh] overflow-y-auto px-6 pb-2">
              {/* Row 1: Work Type + Site */}
              <div className="grid grid-cols-2 gap-4">
                {workOrderMode ? (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-on-surface">Work Type</label>
                    <div className="rounded-xl border border-grey-300 bg-grey-100/60 px-3 py-2 text-sm text-on-surface">
                      Work Order{workOrderMode.poId ? ` · ${workOrderMode.poId}` : ""}
                    </div>
                  </div>
                ) : scopeLocked ? (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-on-surface">Work Type</label>
                    <div className="rounded-xl border border-grey-300 bg-grey-100/60 px-3 py-2 text-sm text-on-surface">
                      {scopeOneOff ? "One-time (single date)" : "Repeating (weekly / monthly)"}
                    </div>
                  </div>
                ) : (
                  <Controller
                    name="workType"
                    control={control}
                    render={({ field }) => (
                      <SearchableSelect
                        label="Work Type"
                        options={workTypeOptions}
                        value={field.value || null}
                        onChange={(v) => field.onChange(v)}
                        error={errors.workType?.message}
                        placeholder="Select work type"
                      />
                    )}
                  />
                )}
                <Controller
                  name="siteId"
                  control={control}
                  render={({ field }) => (
                    <SearchableSelect
                      label="Site"
                      options={siteOptions}
                      value={field.value || null}
                      disabled={!!workOrderMode}
                      onChange={(v) => {
                        field.onChange(v);
                        // Floors/areas/cleaners are site-specific — reset to one blank group.
                        setValue("cleanerIds", []);
                        setValue("profileIds", []);
                        setValue("supervisorIds", []);
                        setValue("outsourceCleanerProfileIds", []);
                        setValue("outsourceSupervisorProfileIds", []);
                        setValue("shiftId", "");
                        didDefaultSupervisors.current = undefined;
                        didDefaultProfiles.current = undefined;
                        setValue("groups", [emptyGroup()], { shouldValidate: false });
                      }}
                      loading={sitesQuery.isLoading}
                      error={errors.siteId?.message}
                      placeholder="Select site"
                    />
                  )}
                />
              </div>

              {/* Scope-view constraint banner (added from a scope "+" cell) */}
              {scopeLocked && (
                <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-on-surface">
                  {scopeOneOff
                    ? "Added to this date only — this is a one-time task and does not repeat."
                    : `Repeats every week on ${scopeWeekdayLabel || "the selected day"} by default. You can switch to a weekly or monthly rule below — daily is not available here.`}
                </div>
              )}
              {scopeInherit && (
                <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-on-surface">
                  {sourceLoading
                    ? "Loading the selected task…"
                    : "Loaded from the selected task — added on this day, keeping the original task's recurrence. Adjust below if needed."}
                </div>
              )}

              {/* Row 2: Date + Expected Start Time */}
              {!hideSchedule && (
              <div className={cn("mt-4 grid gap-4", hideDate ? "grid-cols-1" : "grid-cols-2")}>
                {!hideDate && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="assign-date" className="text-sm font-medium text-on-surface">
                      Date
                    </label>
                    <DateInput
                      id="assign-date"
                      readOnly={scopeLocked}
                      min={workOrderMode?.startDate || undefined}
                      {...register("date")}
                      className={cn(
                        inputClass,
                        errors.date ? "border-danger" : "border-grey-300",
                        scopeLocked && "cursor-not-allowed bg-grey-100/60",
                      )}
                    />
                    {errors.date && <p className="text-xs text-danger">{errors.date.message}</p>}
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="assign-time" className="text-sm font-medium text-on-surface">
                    Expected Start Time
                  </label>
                  <input
                    id="assign-time"
                    type="time"
                    {...register("startTime")}
                    className={cn(inputClass, errors.startTime ? "border-danger" : "border-grey-300")}
                  />
                  {errors.startTime && (
                    <p className="text-xs text-danger">{errors.startTime.message}</p>
                  )}
                </div>
              </div>
              )}

              {/* Work Order: PO reference (hidden in work-order add-tasks mode — fixed by the order). */}
              {workType === "WORK_ORDER" && !workOrderMode && (
                <div className="mt-4 flex flex-col gap-1.5">
                  <label htmlFor="assign-po" className="text-sm font-medium text-on-surface">
                    PO ID
                  </label>
                  <input
                    id="assign-po"
                    type="text"
                    placeholder="e.g. PO-2025-0142"
                    {...register("poId")}
                    className={cn(inputClass, errors.poId ? "border-danger" : "border-grey-300")}
                  />
                  {errors.poId && <p className="text-xs text-danger">{errors.poId.message}</p>}
                </div>
              )}

              {/* Other: behaviour toggles */}
              {workType === "OTHER" && !scopeOneOff && (
                <div className="mt-4 rounded-2xl border border-grey-200 bg-grey-100/40 p-4">
                  <p className="mb-2 text-sm font-medium text-on-surface">Custom behaviour</p>
                  <p className="mb-3 text-xs text-grey-500">
                    Combine behaviours — leave both off for a one-time assignment (like a work
                    order).
                  </p>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-2 text-sm text-on-surface">
                      <input
                        type="checkbox"
                        {...register("otherRepeatWorkingDays")}
                        className="h-4 w-4 rounded border-grey-300 accent-[#0B585A]"
                      />
                      Repeat on the site&apos;s working days (like General)
                    </label>
                    <label className="flex items-center gap-2 text-sm text-on-surface">
                      <input
                        type="checkbox"
                        {...register("otherUseRecurrence")}
                        className="h-4 w-4 rounded border-grey-300 accent-[#0B585A]"
                      />
                      Use a custom recurrence rule (like Periodical)
                    </label>
                  </div>
                </div>
              )}

              {/* General: opt into a custom recurrence rule instead of working days */}
              {workType === "GENERAL_TASK" && !scopeOneOff && !hideSchedule && (
                <div className="mt-4 rounded-2xl border border-grey-200 bg-grey-100/40 p-4">
                  <label className="flex items-center gap-2 text-sm text-on-surface">
                    <input
                      type="checkbox"
                      {...register("generalUseRecurrence")}
                      className="h-4 w-4 rounded border-grey-300 accent-[#0B585A]"
                    />
                    Recurrence
                  </label>
                  <p className="mt-2 text-xs text-grey-500">
                    When enabled, distribute this general task using a custom recurrence rule
                    instead of the site&apos;s working days.
                  </p>
                </div>
              )}

              {/* General (or Other + working-day fill): show the site's working days */}
              {showWorkingDays && !scopeOneOff && (
                <div className="mt-4 rounded-2xl border border-grey-200 bg-primary/5 p-4">
                  <p className="mb-2 text-sm font-medium text-on-surface">Site working days</p>
                  {!siteId ? (
                    <p className="text-xs text-grey-500">
                      Select a site to see the days these tasks will repeat on.
                    </p>
                  ) : (selectedSite?.workingDays?.length ?? 0) > 0 ? (
                    <>
                      <WorkingDaysSelector value={selectedSite?.workingDays ?? []} readOnly />
                      <p className="mt-2 text-xs text-grey-500">
                        Tasks repeat on these days from the selected date
                        {selectedSite?.endDate
                          ? ` until the site end date (${formatDate(selectedSite.endDate)}).`
                          : " (no site end date set — the series is open-ended)."}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-[#E17100]">
                      This site has no working days configured — tasks will repeat every day. Set
                      working days in Site Management first if that is not intended.
                    </p>
                  )}
                </div>
              )}

              {/* Periodical (or Other + recurrence): recurrence settings */}
              {showRecurrence && !scopeOneOff && !hideSchedule && (
                <div className="mt-4 rounded-2xl border border-grey-200 bg-grey-100/40 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-on-surface">Recurrence</p>
                    <button
                      type="button"
                      onClick={applyRecurrenceToAllTasks}
                      title="Give every task this recurrence (overrides per-task schedules)"
                      className="inline-flex items-center gap-1 rounded-lg border border-primary px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Repeat size={12} aria-hidden="true" />
                      Apply to all tasks
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="assign-recurrence-type"
                        className="text-sm font-medium text-on-surface"
                      >
                        Recurrence Type
                      </label>
                      <select
                        id="assign-recurrence-type"
                        {...register("recurrenceType")}
                        className={cn(inputClass, "border-grey-300 bg-white")}
                      >
                        {recurrenceTypeOptions.map((r) => (
                          <option key={r} value={r}>
                            {RECURRENCE_TYPE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                      {errors.recurrenceType && (
                        <p className="text-xs text-danger">{errors.recurrenceType.message}</p>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="assign-recurrence-count"
                        className="text-sm font-medium text-on-surface"
                      >
                        Repeat every
                      </label>
                      <div className="flex items-center gap-2">
                        <Controller
                          name="recurrenceCount"
                          control={control}
                          render={({ field }) => (
                            <input
                              id="assign-recurrence-count"
                              type="number"
                              min="1"
                              value={field.value ?? 1}
                              onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                              className={cn(inputClass, "w-20 border-grey-300 bg-white")}
                            />
                          )}
                        />
                        <span className="text-sm text-grey-500">
                          {recurrenceType === "DAILY"
                            ? "day(s)"
                            : recurrenceType === "WEEKLY"
                              ? "week(s)"
                              : "month(s)"}
                        </span>
                      </div>
                      {errors.recurrenceCount && (
                        <p className="text-xs text-danger">{errors.recurrenceCount.message}</p>
                      )}
                    </div>
                  </div>

                  {recurrenceType === "DAILY" && (
                    <p className="mt-3 text-xs text-grey-500">
                      Occurrences landing on non-working days of the site are skipped.
                    </p>
                  )}

                  {recurrenceType === "WEEKLY" && (
                    <div className="mt-3">
                      <p className="mb-2 text-sm font-medium text-on-surface">On days</p>
                      <Controller
                        name="daysOfWeek"
                        control={control}
                        render={({ field }) => (
                          <WorkingDaysSelector
                            value={field.value ?? []}
                            onChange={field.onChange}
                            error={errors.daysOfWeek?.message}
                          />
                        )}
                      />
                    </div>
                  )}

                  {recurrenceType === "MONTHLY" && (
                    <div className="mt-3">
                      {/* Mode toggle: on a date vs on an ordinal weekday */}
                      <div className="mb-3 inline-flex overflow-hidden rounded-xl border border-grey-300">
                        {(
                          [
                            ["DAY_OF_MONTH", "On a date"],
                            ["DAY_OF_WEEK", "On a weekday"],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setValue("monthlyMode", mode, { shouldValidate: true })}
                            className={cn(
                              "px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              monthlyMode === mode
                                ? "bg-primary text-white"
                                : "bg-white text-on-surface hover:bg-grey-100",
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {monthlyMode === "DAY_OF_MONTH" ? (
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="assign-day-of-month"
                            className="text-sm font-medium text-on-surface"
                          >
                            Day of the month
                          </label>
                          <Controller
                            name="dayOfMonth"
                            control={control}
                            render={({ field }) => (
                              <select
                                id="assign-day-of-month"
                                value={field.value ?? ""}
                                onChange={(e) =>
                                  field.onChange(e.target.value ? parseInt(e.target.value, 10) : undefined)
                                }
                                className={cn(inputClass, "w-40 border-grey-300 bg-white")}
                              >
                                <option value="">Select day</option>
                                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                                  <option key={d} value={d}>
                                    {d}
                                  </option>
                                ))}
                              </select>
                            )}
                          />
                          {errors.dayOfMonth && (
                            <p className="text-xs text-danger">{errors.dayOfMonth.message}</p>
                          )}
                          <p className="text-xs text-grey-500">
                            Days beyond a month&apos;s length fall on its last day (e.g. 31 → Feb 28).
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <label className="text-sm font-medium text-on-surface">
                            On the…
                          </label>
                          {/* Ordinal 1st–4th */}
                          <Controller
                            name="weekOfMonth"
                            control={control}
                            render={({ field }) => (
                              <div className="flex gap-1.5">
                                {WEEK_OF_MONTH_OPTIONS.map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => field.onChange(opt.value)}
                                    aria-pressed={field.value === opt.value}
                                    className={cn(
                                      "h-9 w-11 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                                      field.value === opt.value
                                        ? "bg-primary text-white"
                                        : "bg-white text-on-surface ring-1 ring-grey-300 hover:bg-grey-100",
                                    )}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          />
                          {errors.weekOfMonth && (
                            <p className="text-xs text-danger">{errors.weekOfMonth.message}</p>
                          )}
                          {/* Weekday circles (single-select) */}
                          <Controller
                            name="monthlyWeekday"
                            control={control}
                            render={({ field }) => (
                              <WorkingDaysSelector
                                value={field.value ? [field.value] : []}
                                singleSelect
                                onChange={(days) => field.onChange(days[0])}
                                error={errors.monthlyWeekday?.message}
                              />
                            )}
                          />
                          <p className="text-xs text-grey-500">
                            e.g. the 2nd Wednesday of every{" "}
                            {recurrenceType === "MONTHLY" ? "month" : "period"}.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tasks — grouped by floor & area */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-2">
                  <span className="text-sm font-medium text-on-surface">
                    {seededFromTask ? "Task" : "Tasks"}
                  </span>
                  {!seededFromTask && (
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-ink">
                      {totalTasks} total
                    </span>
                  )}
                </div>

                {seededFromTask ? (
                  <div className="rounded-2xl border border-grey-200 bg-grey-100/40 p-4">
                    {sourceLoading ? (
                      <p className="text-sm text-grey-500">Loading task…</p>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-ink">
                          {seedTask?.name ?? defaultTaskName ?? "Task"}
                        </p>
                        {(seedTask?.floorName || seedTask?.areaName) && (
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-grey-500">
                            <MapPin size={12} aria-hidden="true" />
                            {[seedTask?.floorName, seedTask?.areaName].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-grey-200 bg-white/70 p-4">
                    {!editTaskId && (
                      <TaskComposer
                        key={composerKey}
                        siteId={siteId}
                        floorOptions={floorOptions}
                        floorsLoading={floorsQuery.isLoading}
                        initialLocation={composerInitialLocation}
                        lockFloor={lockFloor && !!defaultFloorId}
                        lockLocation={!!editAreaId}
                        usingProfiles={usingProfiles}
                        cleaners={cleaners}
                        hasTasks={totalTasks > 0}
                        onAddTasks={addTasksAt}
                        getAllTasks={() => (getValues("groups") ?? []).flatMap((g) => g.tasks ?? [])}
                      />
                    )}
                    {totalTasks > 0 ? (
                      <div className={cn("flex flex-col gap-1.5", !editTaskId && "mt-4")}>
                        {groupFields.map((field, index) => {
                          if (restrictGroups && singleGroupIndex >= 0 && index !== singleGroupIndex) return null;
                          return (
                            <GroupTaskRows
                              key={field.id}
                              groupIndex={index}
                              numberOffset={(groups ?? [])
                                .slice(0, index)
                                .reduce((n, g) => n + (g.tasks?.length ?? 0), 0)}
                              floorOptions={floorOptions}
                              assignPerTask={assignPerTask}
                              cleaners={cleaners}
                              usingProfiles={usingProfiles}
                              lockTasks={!!editTaskId}
                              expandedTasks={expandedTaskIds}
                              setExpandedTasks={setExpandedTaskIds}
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-grey-500">
                        No tasks yet — pick a floor and area, then add tasks above.
                      </p>
                    )}
                  </div>
                )}

                {typeof errors.groups?.message === "string" && (
                  <p className="mt-2 text-xs text-danger">{errors.groups.message}</p>
                )}
              </div>

              {/* Expected End Time (derived once tasks exist) */}
              {expectedEndTime && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-primary/5 px-4 py-3">
                  <Clock size={16} className="shrink-0 text-ink" aria-hidden="true" />
                  <span className="text-sm text-on-surface">
                    Expected End Time:{" "}
                    <span className="font-semibold text-ink">{expectedEndTime}</span>
                  </span>
                  <span className="ml-auto text-xs text-grey-500">start + total task durations</span>
                </div>
              )}
              {generalWindow && (taskSlots.overrunsWindow || taskSlots.startsOutsideWindow) && (
                <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                  {taskSlots.startsOutsideWindow
                    ? `Starts outside this day's General window (${generalWindow.start}–${generalWindow.end}).`
                    : `Tasks run past this day's General window end (${generalWindow.end}).`}{" "}
                  You can still save; on other days tasks start relative to that day&apos;s window.
                </p>
              )}

              {/* Cleaner assignment — after the task list */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-3">
                  <span className="text-sm font-medium text-on-surface">
                    {usingProfiles ? "Responsible cleaner slots" : "Assign Cleaners"}
                  </span>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-ink">
                    {!siteId
                      ? "Select a site"
                      : cleanersLoading
                        ? "Loading…"
                        : `${cleaners.length} available`}
                  </span>
                  <div className="ml-auto flex items-center gap-2 rounded-xl border border-grey-300 px-3 py-1.5">
                    <Search size={14} className="text-grey-500" aria-hidden="true" />
                    <input
                      type="text"
                      placeholder={usingProfiles ? "Search slots" : "Search cleaners"}
                      value={cleanerSearch}
                      onChange={(e) => setCleanerSearch(e.target.value)}
                      className="w-32 text-xs text-on-surface outline-none placeholder:text-grey-500"
                      aria-label="Search cleaners"
                    />
                  </div>
                </div>

                {totalTasks > 1 && (
                  <label className="mb-3 flex items-center gap-2 text-sm text-on-surface">
                    <input
                      type="checkbox"
                      {...register("assignPerTask")}
                      className="h-4 w-4 rounded border-grey-300 accent-[#0B585A]"
                    />
                    Assign cleaners per task (otherwise the selection below applies to all{" "}
                    {totalTasks} tasks)
                  </label>
                )}

                {assignPerTask ? (
                  <p className="text-xs text-grey-500">
                    Pick {usingProfiles ? "slots" : "cleaners"} on each task in the location cards above.
                  </p>
                ) : (
                  <>
                    {filteredCleaners.length > 0 && (
                      <div className="mb-3 flex items-center gap-2">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={allFilteredSelected}
                          onClick={toggleSelectAll}
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                            allFilteredSelected
                              ? "border-primary bg-primary text-white"
                              : "border-grey-300 bg-white",
                          )}
                        >
                          {allFilteredSelected && <Check size={10} aria-hidden="true" />}
                        </button>
                        <span className="text-xs text-grey-500 select-none">
                          Select All ({usingProfiles ? "all slots responsible" : "assign every cleaner"})
                        </span>
                      </div>
                    )}

                    {!siteId ? (
                      <p className="text-xs text-grey-500">
                        Select a site to see its {usingProfiles ? "cleaner slots" : "assigned cleaners"}.
                      </p>
                    ) : cleanersLoading ? (
                      <p className="text-xs text-grey-500">Loading…</p>
                    ) : cleaners.length === 0 ? (
                      <p className="text-xs text-grey-500">
                        {usingProfiles
                          ? "This site has no cleaner slots yet."
                          : "No cleaners are assigned to this site."}
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {filteredCleaners.map((cleaner, i) => {
                          const isSelected = selectedCleaners?.includes(cleaner.id) ?? false;
                          const gradient = CLEANER_GRADIENTS[i % CLEANER_GRADIENTS.length]!;
                          return (
                            <button
                              key={cleaner.id}
                              type="button"
                              onClick={() => toggleCleaner(cleaner.id)}
                              aria-pressed={isSelected}
                              className={cn(
                                "flex items-center gap-3 rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                                isSelected
                                  ? "border-primary bg-primary/5 ring-2 ring-primary"
                                  : "border-white/30 bg-white/60 hover:border-grey-300",
                              )}
                            >
                              <div className="relative shrink-0">
                                <div
                                  className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-semibold text-white"
                                  style={{
                                    background: `linear-gradient(135deg, ${gradient.from}, ${gradient.to})`,
                                  }}
                                  aria-hidden="true"
                                >
                                  {cleanerInitials(cleaner)}
                                </div>
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-on-surface">
                                  {cleanerName(cleaner)}
                                </p>
                                {cleaner.email && (
                                  <p className="truncate text-xs text-grey-500">{cleaner.email}</p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {siteId && !cleanersLoading && cleaners.length > 0 && (selectedCleaners?.length ?? 0) === 0 && (
                      <p className="mt-2 text-xs text-grey-500">
                        None selected — this task belongs to all {usingProfiles ? "cleaner slots" : "cleaners"} on the site.
                      </p>
                    )}
                    {(errors.cleanerIds || errors.profileIds) && (
                      <p className="mt-2 text-xs text-danger">
                        {errors.cleanerIds?.message ?? errors.profileIds?.message}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Supervisor assignment — reviewers of these tasks */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-3">
                  <span className="text-sm font-medium text-on-surface">Assign Supervisors</span>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-ink">
                    {!siteId
                      ? "Select a site"
                      : supervisorsQuery.isLoading
                        ? "Loading…"
                        : `${supervisors.length} available`}
                  </span>
                </div>
                <p className="mb-3 text-xs text-grey-500">
                  Selected supervisors will see these tasks to review. Site supervisors are selected
                  by default.
                </p>

                {!siteId ? (
                  <p className="text-xs text-grey-500">
                    Select a site to see its assigned supervisors.
                  </p>
                ) : supervisorsQuery.isLoading ? (
                  <p className="text-xs text-grey-500">Loading supervisors…</p>
                ) : supervisors.length === 0 ? (
                  <p className="text-xs text-grey-500">No supervisors are assigned to this site.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {supervisors.map((sup, i) => {
                      const isSelected = selectedSupervisors?.includes(sup.id) ?? false;
                      const gradient = CLEANER_GRADIENTS[i % CLEANER_GRADIENTS.length]!;
                      return (
                        <button
                          key={sup.id}
                          type="button"
                          onClick={() => toggleSupervisor(sup.id)}
                          aria-pressed={isSelected}
                          className={cn(
                            "flex items-center gap-3 rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                            isSelected
                              ? "border-primary bg-primary/5 ring-2 ring-primary"
                              : "border-white/30 bg-white/60 hover:border-grey-300",
                          )}
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white"
                            style={{
                              background: `linear-gradient(135deg, ${gradient.from}, ${gradient.to})`,
                            }}
                            aria-hidden="true"
                          >
                            {cleanerInitials(sup)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-on-surface">
                              {cleanerName(sup)}
                            </p>
                            {sup.email && (
                              <p className="truncate text-xs text-grey-500">{sup.email}</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {hasOutsource && (
                <>
                  {/* Outsource cleaners — from the site's outsource project */}
                  <div className="mt-6 rounded-2xl border border-[#ED5F25]/30 bg-[#ED5F25]/5 p-4">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="text-sm font-medium text-on-surface">Outsource Cleaners</span>
                      <span className="rounded-full bg-[#ED5F25]/10 px-2.5 py-0.5 text-xs font-medium text-[#ED5F25]">
                        {outsourceProject?.companyName}
                      </span>
                    </div>
                    <p className="mb-3 text-xs text-grey-500">
                      Optional — pick outsource cleaners to work these tasks. Nothing is selected by default.
                    </p>
                    {outsourceCleaners.length === 0 ? (
                      <p className="text-xs text-grey-500">
                        This project has no outsource cleaner slots yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {outsourceCleaners.map((c) => {
                          const isSelected = selectedOutsourceCleaners?.includes(c.id) ?? false;
                          const initials =
                            (c.assignee ?? "").split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "OS";
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => toggleOutsourceCleaner(c.id)}
                              aria-pressed={isSelected}
                              className={cn(
                                "flex items-center gap-3 rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ED5F25]",
                                isSelected
                                  ? "border-[#ED5F25] bg-[#ED5F25]/10 ring-2 ring-[#ED5F25]"
                                  : "border-white/40 bg-white/60 hover:border-[#ED5F25]/40",
                              )}
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ED5F25]/15 text-xs font-semibold text-[#ED5F25]">
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-on-surface">{c.label}</p>
                                <p className="truncate text-xs text-grey-500">{c.assignee ?? "Unassigned"}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Outsource supervisors — from the site's outsource project */}
                  <div className="mt-4 rounded-2xl border border-[#ED5F25]/30 bg-[#ED5F25]/5 p-4">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="text-sm font-medium text-on-surface">Outsource Supervisors</span>
                      <span className="rounded-full bg-[#ED5F25]/10 px-2.5 py-0.5 text-xs font-medium text-[#ED5F25]">
                        {outsourceProject?.companyName}
                      </span>
                    </div>
                    {outsourceSupervisors.length === 0 ? (
                      <p className="text-xs text-grey-500">
                        This project has no outsource supervisor slots yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {outsourceSupervisors.map((s) => {
                          const isSelected = selectedOutsourceSupervisors?.includes(s.id) ?? false;
                          const initials =
                            (s.assignee ?? "").split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "OS";
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => toggleOutsourceSupervisor(s.id)}
                              aria-pressed={isSelected}
                              className={cn(
                                "flex items-center gap-3 rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ED5F25]",
                                isSelected
                                  ? "border-[#ED5F25] bg-[#ED5F25]/10 ring-2 ring-[#ED5F25]"
                                  : "border-white/40 bg-white/60 hover:border-[#ED5F25]/40",
                              )}
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ED5F25]/15 text-xs font-semibold text-[#ED5F25]">
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-on-surface">{s.label}</p>
                                <p className="truncate text-xs text-grey-500">{s.assignee ?? "Unassigned"}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 pb-6 pt-4">
              {activeDraftId && (
                <p className="mb-2 text-xs text-grey-500">Editing a saved draft.</p>
              )}
              {createMutation.isError && (
                <p className="mb-3 text-sm text-danger">{getErrorMessage(createMutation.error)}</p>
              )}
              {updateMutation.isError && (
                <p className="mb-3 text-sm text-danger">{getErrorMessage(updateMutation.error)}</p>
              )}
              {saveDraftMutation.isError && (
                <p className="mb-3 text-sm text-danger">{getErrorMessage(saveDraftMutation.error)}</p>
              )}
              <div className="flex gap-3">
                {!editAssignmentId && !workOrderMode && (
                <button
                  type="button"
                  onClick={() => saveDraftNow(false)}
                  disabled={saveDraftMutation.isPending || createMutation.isPending}
                  className="h-11 shrink-0 rounded-xl border border-primary px-4 text-sm font-medium text-ink transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saveDraftMutation.isPending
                    ? "Saving…"
                    : saveDraftMutation.isSuccess && !isDirty
                      ? "Draft saved"
                      : activeDraftId
                        ? "Update draft"
                        : "Save as draft"}
                </button>
                )}
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending || overrideSubmitting}
                  className="h-11 flex-1 rounded-xl bg-primary text-sm font-medium text-white transition-colors hover:bg-primary-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {overrideSubmitting
                    ? "Saving…"
                    : editAssignmentId
                      ? updateMutation.isPending
                        ? "Updating…"
                        : "Update Assignment"
                      : createMutation.isPending
                        ? "Creating…"
                        : workOrderMode
                          ? `Add Tasks${totalTasks > 0 ? ` (${totalTasks})` : ""}`
                          : `Create Assignment${totalTasks > 0 ? ` (${totalTasks} task${totalTasks === 1 ? "" : "s"})` : ""}`}
                </button>
              </div>
            </div>
          </form>
          </ReferencePhotosContext.Provider>
        </FormProvider>

        {/* Close-with-unsaved-changes prompt */}
        {showClosePrompt && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-black/40 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-2xl ring-1 ring-grey-200">
              <h3 className="text-base font-semibold text-on-surface">Save as draft?</h3>
              <p className="mt-1.5 text-sm text-grey-500">
                You have unsaved changes. Save them as a draft to finish later, or discard.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => saveDraftNow(true)}
                  disabled={saveDraftMutation.isPending}
                  className="h-10 w-full rounded-xl bg-primary text-sm font-medium text-white transition-colors hover:bg-primary-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                >
                  {saveDraftMutation.isPending ? "Saving…" : "Save as draft"}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClosePrompt(false)}
                    className="h-10 flex-1 rounded-xl border border-grey-300 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowClosePrompt(false);
                      onClose();
                    }}
                    className="h-10 flex-1 rounded-xl border border-grey-300 text-sm font-medium text-danger transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
