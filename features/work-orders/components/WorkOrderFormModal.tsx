"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X, Upload, ShieldCheck, MapPin, ArrowRight, MoonStar, Replace } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { TextField } from "@/components/shared/TextField";
import { TimeField } from "@/components/shared/TimeField";
import { SearchableSelect, type SelectOption } from "@/features/user-management/components/SearchableSelect";
import { LocationPicker } from "@/features/user-management/components/LocationPicker";
import { buildMapsLink, parseLatLngFromUrl } from "@/features/user-management/lib/googleMaps";
import { useSites } from "@/features/user-management/hooks/useSites";
import {
  SITE_TYPE_LABELS,
  SITE_TYPE_VALUES,
} from "@/features/user-management/schemas/site.schema";
import { useClientCompanies } from "@/features/user-management/hooks/useClientCompanies";
import { useMe } from "@/features/auth/hooks/useMe";
import { COMPANY_MANAGER_ROLES } from "@/features/users/lib/permissions";
import { useClientBreakdown } from "@/features/work-orders/hooks/useClientBreakdown";
import { useWorkOrderBilling } from "@/features/work-orders/hooks/useWorkOrderBilling";
import {
  breakdownProblem,
  canManageWorkOrderBilling,
  formatAud,
  leftToAssign,
  parseAmount,
} from "@/features/work-orders/lib/billing";
import { useClients } from "@/features/user-management/hooks/useClients";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useCertificateTypes } from "@/features/users/hooks/useCertificateTypes";
import { AddCertificateTypeButton } from "@/features/users/components/AddCertificateTypeButton";
import { MANDATORY_CERTIFICATE_KEYS, isMandatoryCertificate } from "@/features/users/schemas/document.schema";
import { useOutsourceCompanies } from "@/features/outsource/hooks/useOutsourceCompanies";
import {
  useCreateWorkOrder,
  useUpdateWorkOrder,
  useUploadWorkOrderPhotos,
  useDeleteWorkOrderPhoto,
  useWorkOrder,
  useNextPoId,
} from "@/features/work-orders/hooks/useWorkOrders";
import type { WorkOrder } from "@/features/work-orders/schemas/workOrder.schema";
import { outsourceDraft, outsourceInput, outsourceProblem } from "@/features/work-orders/lib/outsource";
import {
  WORK_ORDER_PRICE_TYPE_LABELS,
  WORK_ORDER_PRICE_TYPE_VALUES,
  type WorkOrderPriceType,
} from "@/features/work-orders/schemas/workOrder.schema";
import { CollapsibleSection } from "./CollapsibleSection";
import { OutsourceFields } from "./OutsourceFields";
import { BreakdownCheck, Notice, RemovedAmounts, TaskAmounts } from "./WorkOrderBillingModal";
import { WorkOrderSharesSection } from "./WorkOrderSharesPanel";

/** Browser URL for a stored work-order photo. */
function photoUrl(photoId: string): string {
  return `/api/work-orders/photos/${photoId}`;
}

const SAVE_CLEANING_FIRST = "Save the work order first: the cleaning allocated amount has changed.";

// Picker values for a client company / contact typed in and created with the work order.
const NEW_COMPANY = "__new-client-company__";
const NEW_CONTACT = "__new-client-contact__";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Duration + overnight flag for a work window (end earlier than start = next day). */
function windowInfo(start?: string, end?: string): { overnight: boolean; duration: string } | null {
  if (!start || !end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const s = sh * 60 + sm;
  let e = eh * 60 + em;
  const overnight = e <= s;
  if (overnight) e += 24 * 60;
  const mins = e - s;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return { overnight, duration: `${h}h${m ? ` ${m}m` : ""}` };
}

/** The map link shown for a work order's site: its pin when it has one, else the link someone pasted. */
function siteMapsLink(location: WorkOrder["location"]): string {
  if (location?.latitude != null && location.longitude != null) return buildMapsLink(location.latitude, location.longitude);
  return location?.mapsLink ?? "";
}

interface WorkOrderFormModalProps {
  open: boolean;
  onClose: () => void;
  /** When provided, the modal edits this work order instead of creating a new one. */
  workOrder?: WorkOrder | null;
  onCreated?: (workOrder: WorkOrder) => void;
  onUpdated?: (poId: string) => void;
}

export function WorkOrderFormModal({ open, onClose, workOrder, onCreated, onUpdated }: WorkOrderFormModalProps) {
  const isEdit = !!workOrder;
  const create = useCreateWorkOrder();
  const update = useUpdateWorkOrder();
  const uploadPhotos = useUploadWorkOrderPhotos();
  const deletePhoto = useDeleteWorkOrderPhoto();
  const currentWorkOrder = useWorkOrder(open ? workOrder?.id : undefined);
  const savedPhotos = currentWorkOrder.data?.photos ?? workOrder?.photos ?? [];
  const me = useMe();
  // Client pricing is company-admin/super-admin only.
  const canViewPricing = !!me.data && COMPANY_MANAGER_ROLES.has(me.data.role);
  const canViewClientAmount = canManageWorkOrderBilling(me.data?.role);
  const clientBilling = useWorkOrderBilling(open && canViewClientAmount ? workOrder?.id : undefined);
  // Its amounts must add up to the client amount.
  const breakdown = useClientBreakdown(clientBilling.data);

  const [poId, setPoId] = useState(workOrder?.poId ?? "");
  // New work orders get the next PW-number prefilled; staff can replace it with the client's own PO.
  const nextPo = useNextPoId(open && !isEdit);
  const [poTouched, setPoTouched] = useState(false);
  const [prefilledPo, setPrefilledPo] = useState<string | null>(null);
  if (!isEdit && !poTouched && nextPo.data && nextPo.data !== prefilledPo) {
    setPrefilledPo(nextPo.data);
    setPoId(nextPo.data);
  }
  const [siteId, setSiteId] = useState(workOrder?.siteId ?? "");
  // Site selection mode — a temporary "one-time" site (default on create) vs picking an existing one.
  const [siteMode, setSiteMode] = useState<"one-time" | "existing">(isEdit ? "existing" : "one-time");
  const [otClientCompanyId, setOtClientCompanyId] = useState("");
  // A client company typed into the picker that doesn't exist yet — created with the work order.
  const [otNewCompanyName, setOtNewCompanyName] = useState("");
  const [otClientId, setOtClientId] = useState("");
  // Enter a new client contact (name + email) instead of picking one — always the case for a new company.
  const [otNewContact, setOtNewContact] = useState(false);
  const [otNewClientName, setOtNewClientName] = useState("");
  const [otNewClientEmail, setOtNewClientEmail] = useState("");
  const [otSiteName, setOtSiteName] = useState("");
  const [otSiteType, setOtSiteType] = useState<string>("BUILDING_CLEANING");
  const [otContactPersonName, setOtContactPersonName] = useState("");
  const [otContactNumber, setOtContactNumber] = useState("");
  const [otGoogleMapsLink, setOtGoogleMapsLink] = useState("");
  const [otStreetAddress, setOtStreetAddress] = useState("");
  const [otLatitude, setOtLatitude] = useState<number | null>(null);
  const [otLongitude, setOtLongitude] = useState<number | null>(null);
  const [otGeofenceRadius, setOtGeofenceRadius] = useState("");
  const [otNfcTagId, setOtNfcTagId] = useState("");
  const [description, setDescription] = useState(workOrder?.description ?? "");
  // Edit-mode site rename (the work order's site can't be swapped, only renamed).
  const [editSiteName, setEditSiteName] = useState<string>(workOrder?.siteName ?? "");
  const savedMapsLink = siteMapsLink(workOrder?.location);
  const savedAddress = workOrder?.location?.address ?? "";
  const [editMapsLink, setEditMapsLink] = useState(savedMapsLink);
  const [editAddress, setEditAddress] = useState(savedAddress);
  const locationChanged = editMapsLink.trim() !== savedMapsLink;
  const addressChanged = editAddress.trim() !== savedAddress;
  const [numberOfCleaners, setNumberOfCleaners] = useState(workOrder?.numberOfCleaners ?? 1);
  const [numberOfSupervisors, setNumberOfSupervisors] = useState(workOrder?.numberOfSupervisors ?? 1);
  // Optional first day tasks may be scheduled on.
  const [startDate, setStartDate] = useState<string>(workOrder?.startDate ? workOrder.startDate.slice(0, 10) : "");
  const [startTime, setStartTime] = useState<string>(workOrder?.startTime ? workOrder.startTime.slice(0, 5) : "");
  const [endTime, setEndTime] = useState<string>(workOrder?.endTime ? workOrder.endTime.slice(0, 5) : "");
  // Until it's edited here, the client amount follows the latest saved one, which "Client amount" can also change.
  const savedPriceType = (clientBilling.data ? clientBilling.data.priceType : workOrder?.priceType) ?? "TOTAL_AMOUNT";
  const savedPrice = (clientBilling.data ? clientBilling.data.clientAmount : workOrder?.priceAmount) ?? null;
  const [editedPriceType, setPriceType] = useState<WorkOrderPriceType | null>(null);
  const [editedPrice, setPriceAmount] = useState<string | null>(null);
  const priceType = editedPriceType ?? savedPriceType;
  const priceAmount = editedPrice ?? (savedPrice != null ? String(savedPrice) : "");
  const hourly = priceType === "RATE_PER_HOUR";
  const clientTotal = hourly ? null : parseAmount(priceAmount);
  const priceChanged = priceType !== savedPriceType || parseAmount(priceAmount) !== savedPrice;
  const left = leftToAssign(clientTotal || 0, breakdown.amounts);
  const [cleaningAllocatedType, setCleaningAllocatedType] = useState<WorkOrderPriceType>(
    workOrder?.cleaningAllocatedType ?? "TOTAL_AMOUNT",
  );
  const [cleaningAllocatedAmount, setCleaningAllocatedAmount] = useState<string>(
    workOrder?.cleaningAllocatedAmount != null ? String(workOrder.cleaningAllocatedAmount) : "",
  );
  const [supervisionAllocatedType, setSupervisionAllocatedType] = useState<WorkOrderPriceType>(
    workOrder?.supervisionAllocatedType ?? "RATE_PER_HOUR",
  );
  const [supervisionAllocatedAmount, setSupervisionAllocatedAmount] = useState<string>(
    workOrder?.supervisionAllocatedAmount != null ? String(workOrder.supervisionAllocatedAmount) : "",
  );
  const [certsAll, setCertsAll] = useState<string[]>(
    Array.from(new Set([...MANDATORY_CERTIFICATE_KEYS, ...(workOrder?.requiredCertificatesAllWorkers ?? [])])),
  );
  const [certsAny, setCertsAny] = useState<string[]>(
    (workOrder?.requiredCertificatesAnyWorker ?? []).filter((k) => !isMandatoryCertificate(k)),
  );
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replacementPhotoId = useRef<string | null>(null);
  const [replacingPhoto, setReplacingPhoto] = useState(false);

  const [outsource, setOutsource] = useState(() => outsourceDraft(workOrder));

  const pending = (isEdit ? update.isPending : create.isPending) || deletePhoto.isPending || replacingPhoto;
  const mutationError = isEdit ? update.error : create.error;
  const isError = isEdit ? update.isError : create.isError;

  const sitesQuery = useSites();
  const certOptions = useCertificateTypes();
  const companiesQuery = useClientCompanies();
  const clientsQuery = useClients(otClientCompanyId || undefined, { enabled: !!otClientCompanyId });
  const outsourceCompaniesQuery = useOutsourceCompanies(outsource.enabled);
  const currentSite = isEdit ? sitesQuery.data?.find((s) => s.id === workOrder?.siteId) : undefined;
  const cleaningChanged =
    (cleaningAllocatedAmount.trim() ? Number(cleaningAllocatedAmount) : null) !== (workOrder?.cleaningAllocatedAmount ?? null) ||
    (!!cleaningAllocatedAmount.trim() && cleaningAllocatedType !== workOrder?.cleaningAllocatedType);
  // One-time sites belong to their own work order and can't be reused — only regular sites and
  // reusable work order sites are offered (plus the current site when editing).
  const siteOptions: SelectOption[] = useMemo(
    () =>
      (sitesQuery.data ?? [])
        .filter((s) => !s.oneTimeSite || s.id === workOrder?.siteId)
        .map((s) => ({
          value: s.id,
          label: s.name,
          sublabel: s.workOrderSite ? "Work order site" : undefined,
        })),
    [sitesQuery.data, workOrder?.siteId],
  );
  const companyOptions: SelectOption[] = useMemo(
    () => [
      ...(companiesQuery.data ?? []).map((c) => ({ value: c.id, label: c.name, sublabel: c.email ?? undefined })),
      ...(otNewCompanyName
        ? [{ value: NEW_COMPANY, label: otNewCompanyName, sublabel: "New client company — created with this work order" }]
        : []),
    ],
    [companiesQuery.data, otNewCompanyName],
  );
  const clientOptions: SelectOption[] = useMemo(
    () => [
      ...(clientsQuery.data ?? []).map((c) => ({ value: c.id, label: c.name, sublabel: c.email ?? undefined })),
      { value: NEW_CONTACT, label: "+ New client contact" },
    ],
    [clientsQuery.data],
  );
  const isNewCompany = !!otNewCompanyName;
  const isNewContact = isNewCompany || otNewContact;
  // WORK_ORDER is an internal category and isn't offered for manual selection.
  const siteTypeOptions: SelectOption[] = useMemo(
    () =>
      SITE_TYPE_VALUES.filter((v) => v !== "WORK_ORDER").map((v) => ({
        value: v,
        label: SITE_TYPE_LABELS[v],
      })),
    [],
  );

  function handleOtCompanyChange(id: string) {
    if (id === NEW_COMPANY) return;
    setOtClientCompanyId(id);
    setOtNewCompanyName("");
    setOtClientId("");
    setOtNewContact(false);
  }

  /** Typed a client company name in the picker: reuse an exact match, otherwise create it with the work order. */
  function handleOtCompanyCreate(name: string) {
    const existing = (companiesQuery.data ?? []).find((c) => c.name.trim().toLowerCase() === name.toLowerCase());
    if (existing) {
      handleOtCompanyChange(existing.id);
      return;
    }
    setOtNewCompanyName(name);
    setOtClientCompanyId("");
    setOtClientId("");
    setOtNewContact(true);
  }

  function handleOtContactChange(id: string) {
    if (id === NEW_CONTACT) {
      setOtNewContact(true);
      setOtClientId("");
      return;
    }
    setOtNewContact(false);
    setOtClientId(id);
  }

  /** Typed a contact name in the picker: start a new contact with that name. */
  function handleOtContactCreate(name: string) {
    setOtNewContact(true);
    setOtClientId("");
    setOtNewClientName(name);
  }

  // Client and cleaning amounts are priced independently; switching a section's basis clears its own amount.
  function handlePriceTypeChange(value: WorkOrderPriceType) {
    if (value === priceType) return;
    setPriceType(value);
    setPriceAmount("");
  }

  function handleCleaningTypeChange(value: WorkOrderPriceType) {
    if (value === cleaningAllocatedType) return;
    setCleaningAllocatedType(value);
    setCleaningAllocatedAmount("");
  }

  function handleSupervisionTypeChange(value: WorkOrderPriceType) {
    if (value === supervisionAllocatedType) return;
    setSupervisionAllocatedType(value);
    setSupervisionAllocatedAmount("");
  }

  // A client company with exactly one contact needs no choice — preselect it.
  useEffect(() => {
    const list = clientsQuery.data;
    if (otClientCompanyId && list && list.length === 1 && !otClientId && !otNewContact) {
      setOtClientId(list[0]!.id);
    }
  }, [clientsQuery.data, otClientCompanyId, otClientId, otNewContact]);

  const previews = useMemo(() => pendingFiles.map((f) => ({ file: f, url: URL.createObjectURL(f) })), [pendingFiles]);

  /** Toggle a certificate within one requirement group, keeping the two groups mutually exclusive. */
  function toggleCert(type: string, group: "all" | "any") {
    // Mandatory certs are always required for every worker and cannot be moved or removed.
    if (isMandatoryCertificate(type)) return;
    if (group === "all") {
      setCertsAll((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
      setCertsAny((prev) => prev.filter((t) => t !== type));
    } else {
      setCertsAny((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
      setCertsAll((prev) => prev.filter((t) => t !== type));
    }
  }

  function handleClose() {
    if (pending || uploadPhotos.isPending) return;
    setFormError(null);
    create.reset();
    update.reset();
    setPendingFiles([]);
    if (!isEdit) {
      setPoId("");
      setPoTouched(false);
      setPrefilledPo(null);
      setSiteMode("one-time");
      setOtClientCompanyId("");
      setOtNewCompanyName("");
      setOtClientId("");
      setOtNewContact(false);
      setOtNewClientName("");
      setOtNewClientEmail("");
      setOtSiteName("");
      setOtSiteType("BUILDING_CLEANING");
      setOtContactPersonName("");
      setOtContactNumber("");
      setOtGoogleMapsLink("");
      setOtStreetAddress("");
      setOtLatitude(null);
      setOtLongitude(null);
      setOtGeofenceRadius("");
      setOtNfcTagId("");
    }
    onClose();
  }

  function addFiles(files: FileList | null) {
    if (!files) return;
    const selectedFiles = Array.from(files);
    setPendingFiles((prev) => [...prev, ...selectedFiles]);
  }

  function removePhoto(photoId: string) {
    if (!workOrder || pending || uploadPhotos.isPending) return;
    setFormError(null);
    deletePhoto.mutate(
      { id: workOrder.id, photoId },
      { onError: (error) => setFormError(`Could not remove photo: ${getErrorMessage(error)}`) },
    );
  }

  async function replacePhoto(file: File | undefined) {
    const photoId = replacementPhotoId.current;
    replacementPhotoId.current = null;
    if (!file || !photoId || !workOrder || pending || uploadPhotos.isPending) return;
    setFormError(null);
    setReplacingPhoto(true);
    let uploaded = false;
    try {
      await uploadPhotos.mutateAsync({ id: workOrder.id, files: [file] });
      uploaded = true;
      await deletePhoto.mutateAsync({ id: workOrder.id, photoId });
    } catch (error) {
      setFormError(`${uploaded ? "New photo uploaded, but the original could not be removed" : "Could not replace photo"}: ${getErrorMessage(error)}`);
    } finally {
      setReplacingPhoto(false);
    }
  }

  function validate(): string | null {
    if (isEdit && !poId.trim()) return "Enter the PO ID.";
    if (!isEdit && siteMode === "one-time") {
      if (!otSiteName.trim()) return "Enter a site name for the one-time site.";
      if (!otClientCompanyId && !isNewCompany) return "Select a client company or type a new client company name.";
      if (isNewCompany && otNewCompanyName.trim().length < 2) return "The client company name must be at least 2 characters.";
      if (isNewContact) {
        if (otNewClientName.trim().length < 2) return "Enter the client contact's name (at least 2 characters).";
        if (!otNewClientEmail.trim()) return "Enter the client contact's email address.";
        if (!EMAIL_PATTERN.test(otNewClientEmail.trim())) return "Enter a valid email address for the client contact.";
      } else if (!otClientId) {
        return "Select a client contact for the one-time site.";
      }
    } else if (!siteId) {
      return "Select a site.";
    }
    if (isEdit && locationChanged && workOrder?.location?.latitude != null && !parseLatLngFromUrl(editMapsLink)) {
      return "Pick the new location on the map, or paste a full Google Maps link. Short links don't show the exact place.";
    }
    if (!hourly && breakdown.priced > 0 && (breakdown.changed || priceChanged)) {
      const problem = breakdownProblem(clientTotal, breakdown.amounts);
      if (problem) return `Breakdown by task: ${problem}`;
    }
    if (priceAmount.trim()) {
      const price = Number(priceAmount);
      if (Number.isNaN(price) || price < 0) return "Enter a valid price (0 or more).";
    }
    const outsourcing = outsourceProblem(outsource, outsourceCompaniesQuery.data?.find((c) => c.id === outsource.companyId)?.email);
    if (outsourcing) return outsourcing;
    if (!outsource.enabled && cleaningAllocatedAmount.trim()) {
      const allocated = Number(cleaningAllocatedAmount);
      if (Number.isNaN(allocated) || allocated < 0) return "Enter a valid cleaning allocated amount (0 or more).";
    }
    if (supervisionAllocatedAmount.trim()) {
      const allocated = Number(supervisionAllocatedAmount);
      if (Number.isNaN(allocated) || allocated < 0) return "Enter a valid supervisor allocated amount (0 or more).";
    }
    if (!startTime && endTime) return "Enter a start time when setting an end time.";
    return null;
  }

  function handleSubmit() {
    if (pending || uploadPhotos.isPending) return;
    const error = validate();
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    const trimmedPo = poId.trim();

    const parsedPrice = priceAmount.trim() ? Number(priceAmount) : undefined;
    const parsedAllocated = !outsource.enabled && cleaningAllocatedAmount.trim() ? Number(cleaningAllocatedAmount) : undefined;
    const parsedSupervision = supervisionAllocatedAmount.trim() ? Number(supervisionAllocatedAmount) : undefined;
    const pricePayload = {
      priceType: parsedPrice != null ? priceType : undefined,
      priceAmount: parsedPrice,
      cleaningAllocatedAmount: parsedAllocated,
      cleaningAllocatedType: parsedAllocated != null ? cleaningAllocatedType : undefined,
      supervisionAllocatedAmount: parsedSupervision,
      supervisionAllocatedType: parsedSupervision != null ? supervisionAllocatedType : undefined,
    };
    const timePayload = {
      startDate: startDate || undefined,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
    };

    if (isEdit && workOrder) {
      const pin = locationChanged ? parseLatLngFromUrl(editMapsLink) : null;
      update.mutate(
        {
          id: workOrder.id,
          input: {
            poId: trimmedPo,
            siteName: editSiteName.trim() || undefined,
            ...(locationChanged ? { googleMapsLink: editMapsLink.trim() } : {}),
            ...(pin ? { latitude: pin.lat, longitude: pin.lng } : {}),
            ...(addressChanged ? { streetAddress: editAddress.trim() } : {}),
            description: description.trim() || undefined,
            numberOfCleaners,
            numberOfSupervisors,
            ...pricePayload,
            ...breakdown.payload(priceChanged, hourly),
            ...timePayload,
            requiredCertificatesAllWorkers: certsAll,
            requiredCertificatesAnyWorker: certsAny,
            ...outsourceInput(outsource, workOrder),
            status: workOrder.status,
          },
        },
        {
          onSuccess: async () => {
            if (pendingFiles.length > 0) {
              try {
                await uploadPhotos.mutateAsync({ id: workOrder.id, files: pendingFiles });
              } catch (error) {
                setFormError(`Work order saved, but the photos could not be uploaded: ${getErrorMessage(error)}`);
                return;
              }
            }
            onUpdated?.(trimmedPo);
            handleClose();
          },
        },
      );
      return;
    }

    if (create.data) {
      uploadPhotos.mutate(
        { id: create.data.id, files: pendingFiles },
        {
          onSuccess: (saved) => {
            onCreated?.(saved);
            handleClose();
          },
          onError: (error) => setFormError(`Work order saved, but the photos could not be uploaded: ${getErrorMessage(error)}`),
        },
      );
      return;
    }

    const oneTime = siteMode === "one-time";
    create.mutate(
      {
        poId: trimmedPo || undefined,
        ...(oneTime
          ? {
              oneTimeSite: true,
              oneTimeSiteDetails: {
                ...(isNewCompany
                  ? { newClientCompanyName: otNewCompanyName.trim() }
                  : { clientCompanyId: otClientCompanyId }),
                ...(isNewContact
                  ? { newClientName: otNewClientName.trim(), newClientEmail: otNewClientEmail.trim() }
                  : { clientId: otClientId }),
                siteName: otSiteName.trim(),
                siteType: otSiteType,
                contactPersonName: otContactPersonName.trim() || undefined,
                contactNumber: otContactNumber.trim() || undefined,
                googleMapsLink: otGoogleMapsLink.trim() || undefined,
                streetAddress: otStreetAddress.trim() || undefined,
                latitude: otLatitude,
                longitude: otLongitude,
                geofenceRadiusMeters: otGeofenceRadius.trim() ? Number(otGeofenceRadius) : undefined,
                nfcTagId: otNfcTagId.trim() || undefined,
              },
            }
          : { siteId }),
        description: description.trim() || undefined,
        numberOfCleaners,
        numberOfSupervisors,
        ...pricePayload,
        ...timePayload,
        requiredCertificatesAllWorkers: certsAll,
        requiredCertificatesAnyWorker: certsAny,
        ...outsourceInput(outsource),
      },
      {
        onSuccess: async (created) => {
          if (pendingFiles.length > 0) {
            try {
              const saved = await uploadPhotos.mutateAsync({ id: created.id, files: pendingFiles });
              onCreated?.(saved);
              handleClose();
              return;
            } catch (error) {
              setFormError(`Work order saved, but the photos could not be uploaded: ${getErrorMessage(error)}`);
              return;
            }
          }
          onCreated?.(created);
          handleClose();
        },
      },
    );
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? "Edit work order" : "New work order"}
      description="Out-of-scope client work for a site."
      maxWidthClassName="max-w-xl"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <TextField
            label="PO ID"
            name="wo-po"
            required={isEdit}
            value={poId}
            onChange={(e) => {
              setPoTouched(true);
              setPoId(e.target.value);
            }}
            placeholder={isEdit ? "e.g. PO-2025-0142" : nextPo.isLoading ? "Generating…" : "e.g. PW-25"}
          />
          {!isEdit && (
            <p className="text-xs text-grey-500">
              Generated automatically. Replace it with the client&apos;s PO number if they gave you one — or leave it
              blank to use the next PW- number.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-on-surface">
            Site<span className="ml-0.5 text-error">*</span>
          </label>

          {isEdit ? (
            <>
              <TextField
                label="Site name"
                name="wo-edit-site-name"
                value={editSiteName}
                onChange={(e) => setEditSiteName(e.target.value)}
                placeholder="Site name"
              />
              <TextField
                label="Site address (optional)"
                name="wo-edit-address"
                value={editAddress}
                maxLength={1024}
                onChange={(e) => setEditAddress(e.target.value)}
                placeholder="e.g. 549 Morris Road, Truganina VIC 3029"
                hint="Printed on quotations and invoices."
              />
              <CollapsibleSection
                title="Location on the map"
                summary={locationChanged ? "Changed, not saved yet" : savedMapsLink ? "Set" : "Not set"}
              >
                <div className="flex flex-col gap-3">
                  <TextField
                    label="Google Maps location link"
                    name="wo-edit-maps"
                    value={editMapsLink}
                    maxLength={2048}
                    onChange={(e) => setEditMapsLink(e.target.value)}
                    placeholder="Paste a Google Maps URL or pick on the map"
                  />
                  <LocationPicker value={editMapsLink} onChange={setEditMapsLink} onAddressFound={setEditAddress} />
                </div>
              </CollapsibleSection>
              {locationChanged && !addressChanged && savedAddress && (
                <Notice tone="info">The location has changed. Check the site address still matches it.</Notice>
              )}
              {(locationChanged || addressChanged) && currentSite && !currentSite.oneTimeSite && (
                <Notice tone="info">
                  {currentSite.name} is a regular site, so its new address and location also apply to its other work.
                </Notice>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {([
                  ["one-time", "One-time site"],
                  ["existing", "Existing site"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSiteMode(value)}
                    className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                      siteMode === value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-grey-300 text-on-surface hover:bg-grey-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {siteMode === "existing" ? (
                <SearchableSelect
                  options={siteOptions}
                  value={siteId || null}
                  onChange={setSiteId}
                  loading={sitesQuery.isLoading}
                  placeholder="Select site"
                  searchPlaceholder="Search sites…"
                />
              ) : (
                <div className="flex flex-col gap-4 rounded-xl border border-grey-200 bg-grey-50/60 p-3.5">
                  <p className="text-xs text-grey-500">
                    A temporary site is saved from the details below. It appears in Operations until this
                    work order is completed.
                  </p>
                  <TextField
                    label="Site name"
                    name="wo-ot-site-name"
                    required
                    value={otSiteName}
                    onChange={(e) => setOtSiteName(e.target.value)}
                    placeholder="e.g. North Boundary Fence"
                  />
                  <SearchableSelect
                    label="Site type"
                    required
                    options={siteTypeOptions}
                    value={otSiteType}
                    onChange={setOtSiteType}
                    placeholder="Select a site type"
                    searchPlaceholder="Search site types…"
                    emptyMessage="No site types"
                  />
                  <div className="flex flex-col gap-4">
                    <SearchableSelect
                      label="Client company"
                      required
                      options={companyOptions}
                      value={isNewCompany ? NEW_COMPANY : otClientCompanyId || null}
                      onChange={handleOtCompanyChange}
                      onCreate={handleOtCompanyCreate}
                      createLabel={(name) => `Add new client company "${name}"`}
                      loading={companiesQuery.isLoading}
                      placeholder="Select or type a client company"
                      searchPlaceholder="Search or type a new client company…"
                      emptyMessage="No client companies found."
                      hint={
                        isNewCompany
                          ? "This client company is created with the work order."
                          : "Pick an existing client company, or type a new name to add one."
                      }
                    />
                    {!isNewCompany && (
                      <SearchableSelect
                        label="Client contact"
                        required
                        options={clientOptions}
                        value={otNewContact ? NEW_CONTACT : otClientId || null}
                        onChange={handleOtContactChange}
                        onCreate={handleOtContactCreate}
                        createLabel={(name) => `Add new client contact "${name}"`}
                        disabled={!otClientCompanyId}
                        loading={!!otClientCompanyId && clientsQuery.isLoading}
                        placeholder={otClientCompanyId ? "Select a client contact" : "Select a client company first"}
                        searchPlaceholder="Search or type a new client contact…"
                        emptyMessage="This client company has no contacts yet."
                      />
                    )}
                    {isNewContact && (
                      <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <TextField
                            label="Client contact name"
                            name="wo-ot-new-client-name"
                            required
                            value={otNewClientName}
                            onChange={(e) => setOtNewClientName(e.target.value)}
                            placeholder="e.g. Jane Smith"
                          />
                          <TextField
                            label="Client contact email"
                            name="wo-ot-new-client-email"
                            type="email"
                            required
                            value={otNewClientEmail}
                            onChange={(e) => setOtNewClientEmail(e.target.value)}
                            placeholder="jane@example.com"
                          />
                        </div>
                        <p className="text-xs text-grey-500">
                          The contact is created with the work order and emailed an invite to the client portal.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin size={16} className="text-primary" aria-hidden="true" />
                      <span className="text-sm font-medium text-on-surface">Location</span>
                    </div>
                    <TextField
                      label="Google Maps location link"
                      name="wo-ot-maps"
                      value={otGoogleMapsLink}
                      onChange={(e) => setOtGoogleMapsLink(e.target.value)}
                      placeholder="Paste a Google Maps URL or pick on the map"
                    />
                    <div className="rounded-xl border border-grey-200 bg-white p-3">
                      <LocationPicker
                        value={otGoogleMapsLink}
                        onChange={setOtGoogleMapsLink}
                        onCoordsChange={(coords) => {
                          setOtLatitude(coords.lat);
                          setOtLongitude(coords.lng);
                        }}
                        onAddressFound={(address) => setOtStreetAddress((typed) => typed || address)}
                      />
                    </div>
                    <TextField
                      label="Site address (optional)"
                      name="wo-ot-address"
                      value={otStreetAddress}
                      onChange={(e) => setOtStreetAddress(e.target.value)}
                    />
                    <TextField
                      label="Check-in geofence radius (m)"
                      name="wo-ot-geofence"
                      type="number"
                      min={0}
                      value={otGeofenceRadius}
                      onChange={(e) => setOtGeofenceRadius(e.target.value)}
                      placeholder="Defaults to 100m"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField
                      label="Site contact name"
                      name="wo-ot-contact-name"
                      value={otContactPersonName}
                      onChange={(e) => setOtContactPersonName(e.target.value)}
                    />
                    <TextField
                      label="Site contact number"
                      name="wo-ot-contact-number"
                      value={otContactNumber}
                      onChange={(e) => setOtContactNumber(e.target.value)}
                    />
                  </div>

                  <TextField
                    label="NFC tag id (optional)"
                    name="wo-ot-nfc"
                    value={otNfcTagId}
                    onChange={(e) => setOtNfcTagId(e.target.value)}
                    placeholder="Scan or enter the site's NFC tag id"
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!outsource.enabled && (
            <TextField
              label="Cleaners"
              name="wo-cleaners"
              type="number"
              min={0}
              value={numberOfCleaners}
              onChange={(e) => setNumberOfCleaners(Math.max(0, Number(e.target.value) || 0))}
            />
          )}
          <TextField
            label="Supervisors"
            name="wo-supervisors"
            type="number"
            min={0}
            value={numberOfSupervisors}
            onChange={(e) => setNumberOfSupervisors(Math.max(0, Number(e.target.value) || 0))}
          />
        </div>

        <TextField
          label="Start date (optional)"
          name="wo-start-date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Work window (optional)</span>
          <div className="rounded-2xl border border-grey-200 bg-grey-100/40 p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <TimeField label="Start" value={startTime} onChange={setStartTime} />
              </div>
              <ArrowRight size={16} className="mb-3 shrink-0 text-grey-400" aria-hidden="true" />
              <div className="flex-1">
                <TimeField label="End (optional)" value={endTime} onChange={setEndTime} />
              </div>
            </div>
            {(() => {
              const info = windowInfo(startTime, endTime);
              if (!info) return null;
              return (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-ink">
                    {info.duration}
                  </span>
                  {info.overnight && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-600">
                      <MoonStar size={12} aria-hidden="true" />
                      Overnight — ends next day
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
          <p className="text-xs text-grey-500">
            Set an end earlier than the start for an overnight window. Cleaners can check in from 5 hours
            before the start, and are auto checked-out 5 hours after the end.
          </p>
        </div>

        <OutsourceFields value={outsource} onChange={setOutsource} workOrder={workOrder} />

        {canViewClientAmount && (
        <div className="flex flex-col gap-4">
          <span className="text-sm font-medium text-on-surface">Price</span>

          {/* Client amount — total price or hourly rate */}
          <div className="flex flex-col gap-2 rounded-xl border border-grey-200 bg-grey-50/60 p-3.5">
            <span className="text-sm font-medium text-on-surface">Client amount</span>
            <div className="flex flex-wrap gap-2">
              {WORK_ORDER_PRICE_TYPE_VALUES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handlePriceTypeChange(value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    priceType === value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-grey-300 text-on-surface hover:bg-grey-100"
                  }`}
                >
                  {WORK_ORDER_PRICE_TYPE_LABELS[value]}
                </button>
              ))}
            </div>
            <TextField
              label={priceType === "RATE_PER_HOUR" ? "Client rate per hour (AUD)" : "Client total amount (AUD)"}
              name="wo-price"
              type="number"
              min={0}
              step="0.01"
              value={priceAmount}
              onChange={(e) => setPriceAmount(e.target.value)}
              placeholder={priceType === "RATE_PER_HOUR" ? "e.g. 50.00" : "e.g. 250.00"}
              hint="Excluding GST. 10% GST is added on quotations and invoices."
            />
            {!isEdit && (
              <p className="text-xs text-grey-600">Once this work order has tasks, you can also give each task its own amount here.</p>
            )}
            {isEdit && clientBilling.isError && (
              <p role="alert" className="text-xs font-medium text-error">
                The breakdown by task couldn&apos;t be loaded: {getErrorMessage(clientBilling.error)}
              </p>
            )}
            {hourly && breakdown.saved && (
              <Notice>An hourly rate can&apos;t be broken down by task. Saving removes the breakdown.</Notice>
            )}
            {!hourly && (breakdown.tasks.length > 0 || breakdown.saved) && (
              <CollapsibleSection
                title="Breakdown by task"
                summary={
                  breakdown.priced === 0
                    ? "Optional"
                    : left === 0
                      ? "Matches the client amount"
                      : left > 0
                        ? `${formatAud(left)} left to assign`
                        : `${formatAud(-left)} over the client amount`
                }
              >
                <div className="flex flex-col gap-4">
                  {!!clientBilling.data?.removed.length && <RemovedAmounts removed={clientBilling.data.removed} />}
                  {breakdown.tasks.length > 0 && (
                    <TaskAmounts tasks={breakdown.tasks} values={breakdown.values} amounts={breakdown.amounts} onChange={breakdown.setAmount} />
                  )}
                  {breakdown.priced > 0 && (
                    <BreakdownCheck clientAmount={clientTotal} amounts={breakdown.amounts} onUseSum={setPriceAmount} />
                  )}
                  {(breakdown.priced > 0 || (breakdown.saved && !breakdown.changed)) && (
                    <button
                      type="button"
                      onClick={breakdown.clear}
                      className="self-start rounded-lg border border-grey-300 px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Remove breakdown, use one amount
                    </button>
                  )}
                </div>
              </CollapsibleSection>
            )}
          </div>

          {!canViewPricing && workOrder && !outsource.enabled && <WorkOrderSharesSection workOrder={currentWorkOrder.data ?? workOrder} />}
          {canViewPricing && (
          <>
          {/* Cleaning allocated amount — total price or hourly rate, priced independently */}
          {!outsource.enabled && (
          <div className="flex flex-col gap-2 rounded-xl border border-grey-200 bg-grey-50/60 p-3.5">
            <span className="text-sm font-medium text-on-surface">Cleaning allocated amount</span>
            <div className="flex flex-wrap gap-2">
              {WORK_ORDER_PRICE_TYPE_VALUES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleCleaningTypeChange(value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    cleaningAllocatedType === value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-grey-300 text-on-surface hover:bg-grey-100"
                  }`}
                >
                  {WORK_ORDER_PRICE_TYPE_LABELS[value]}
                </button>
              ))}
            </div>
            <TextField
              label={
                cleaningAllocatedType === "RATE_PER_HOUR"
                  ? "Cleaning rate per hour (AUD)"
                  : "Cleaning allocated amount (AUD)"
              }
              name="wo-cleaning-amount"
              type="number"
              min={0}
              step="0.01"
              value={cleaningAllocatedAmount}
              onChange={(e) => setCleaningAllocatedAmount(e.target.value)}
              placeholder={cleaningAllocatedType === "RATE_PER_HOUR" ? "e.g. 25.00" : "e.g. 300.00"}
            />
            {workOrder && (
              <WorkOrderSharesSection workOrder={currentWorkOrder.data ?? workOrder} blocked={cleaningChanged ? SAVE_CLEANING_FIRST : undefined} />
            )}
          </div>
          )}

          {/* Supervisor allocated amount — what supervisors are paid on this work order (invoices) */}
          <div className="flex flex-col gap-2 rounded-xl border border-grey-200 bg-grey-50/60 p-3.5">
            <span className="text-sm font-medium text-on-surface">Supervisor allocated amount</span>
            <div className="flex flex-wrap gap-2">
              {WORK_ORDER_PRICE_TYPE_VALUES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleSupervisionTypeChange(value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    supervisionAllocatedType === value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-grey-300 text-on-surface hover:bg-grey-100"
                  }`}
                >
                  {WORK_ORDER_PRICE_TYPE_LABELS[value]}
                </button>
              ))}
            </div>
            <TextField
              label={
                supervisionAllocatedType === "RATE_PER_HOUR"
                  ? "Supervisor rate per hour (AUD)"
                  : "Supervisor allocated amount (AUD, shared by the supervisors)"
              }
              name="wo-supervision-amount"
              type="number"
              min={0}
              step="0.01"
              value={supervisionAllocatedAmount}
              onChange={(e) => setSupervisionAllocatedAmount(e.target.value)}
              placeholder={supervisionAllocatedType === "RATE_PER_HOUR" ? "e.g. 35.00" : "e.g. 150.00"}
            />
          </div>

          <p className="text-xs text-grey-500">
            The client amount is what you charge; the cleaning and supervisor amounts are what you allocate to the
            cleaners and supervisors (used on their invoices). Each can be a total price or an hourly rate, independently.
          </p>
          </>
          )}
        </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="wo-desc" className="text-sm font-medium text-on-surface">
            What needs to be done
          </label>
          <textarea
            id="wo-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="e.g. Clean the outside fence along the north boundary."
            className="rounded-xl border border-grey-300 bg-white px-3.5 py-2.5 text-sm text-on-surface outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Photos */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-on-surface">Photos from the client</span>
          <div className="flex flex-wrap gap-2">
            {isEdit &&
              savedPhotos.map((p) => (
                <div key={p.id} className="relative h-20 w-20 overflow-hidden rounded-lg border border-grey-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(p.id)} alt={p.originalFilename ?? "Work order photo"} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    title="Remove photo"
                    disabled={pending || uploadPhotos.isPending}
                    onClick={() => removePhoto(p.id)}
                    className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Replace ${p.originalFilename ?? "photo"}`}
                    title="Replace photo"
                    disabled={pending || uploadPhotos.isPending}
                    onClick={() => {
                      replacementPhotoId.current = p.id;
                      replaceInputRef.current?.click();
                    }}
                    className="absolute bottom-0.5 right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white"
                  >
                    <Replace size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            {previews.map((p, i) => (
              <div key={p.url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-grey-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.file.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label="Remove photo"
                  disabled={pending || uploadPhotos.isPending}
                  onClick={() => setPendingFiles((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              disabled={pending || uploadPhotos.isPending}
              onClick={() => fileInputRef.current?.click()}
              className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-grey-300 text-xs text-grey-500 transition-colors hover:border-primary hover:text-ink"
            >
              <Upload size={16} aria-hidden="true" />
              Add
            </button>
            <input
              ref={fileInputRef}
              type="file"
              disabled={pending || uploadPhotos.isPending}
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.currentTarget.value = "";
              }}
            />
            <input
              ref={replaceInputRef}
              type="file"
              aria-label="Replacement photo"
              accept="image/*"
              disabled={pending || uploadPhotos.isPending}
              className="hidden"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                void replacePhoto(file);
              }}
            />
          </div>
        </div>

        {/* Required certificates */}
        <div className="flex flex-col gap-3 rounded-xl border border-grey-200 bg-grey-50/60 p-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-primary" aria-hidden="true" />
            <span className="text-sm font-medium text-on-surface">Required certificates</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-grey-500">
              Mandatory for all workers
            </span>
            <p className="text-xs text-grey-500">
              Every cleaner and supervisor assigned to this work order must hold a verified, non-expired
              copy of each certificate below. VEVO / Working Rights, Police Check and ABN Registration are
              mandatory and always required.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(certOptions.data ?? []).map((opt) => {
                const mandatory = isMandatoryCertificate(opt.key);
                return (
                  <label key={`all-${opt.key}`} className="flex items-center gap-2 text-sm text-on-surface">
                    <input
                      type="checkbox"
                      checked={mandatory || certsAll.includes(opt.key)}
                      disabled={mandatory}
                      onChange={() => toggleCert(opt.key, "all")}
                      className="h-4 w-4 rounded border-grey-300 text-primary focus:ring-primary/30"
                    />
                    <span className="flex items-center gap-1.5">
                      {opt.label}
                      {mandatory && (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                          Mandatory
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
            <AddCertificateTypeButton onCreated={(key) => toggleCert(key, "all")} />
          </div>
          <div className="flex flex-col gap-1.5 border-t border-grey-200 pt-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-grey-500">
              At least one worker
            </span>
            <p className="text-xs text-grey-500">
              At least one assigned worker (cleaner or supervisor) must hold each certificate below. A
              supervisor holding it also satisfies it for the cleaners.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(certOptions.data ?? []).filter((opt) => !isMandatoryCertificate(opt.key)).map((opt) => (
                <label key={`any-${opt.key}`} className="flex items-center gap-2 text-sm text-on-surface">
                  <input
                    type="checkbox"
                    checked={certsAny.includes(opt.key)}
                    onChange={() => toggleCert(opt.key, "any")}
                    className="h-4 w-4 rounded border-grey-300 text-primary focus:ring-primary/30"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
            <AddCertificateTypeButton onCreated={(key) => toggleCert(key, "any")} />
          </div>
        </div>

        {(formError || isError) && (
          <p className="text-sm font-medium text-error">
            {formError ?? getErrorMessage(mutationError)}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full border border-grey-300 px-4 py-2 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={pending || uploadPhotos.isPending}
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {pending || uploadPhotos.isPending ? "Saving…" : isEdit ? "Save changes" : create.data ? "Retry photo upload" : "Create work order"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
