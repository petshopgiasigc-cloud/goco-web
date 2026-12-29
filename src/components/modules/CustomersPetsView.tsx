"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  Edit3,
  ExternalLink,
  FileHeart,
  PawPrint,
  Plus,
  Receipt,
  Syringe,
  Trash2,
  User,
  UserPlus,
  Wallet,
} from "lucide-react";
import {
  CashflowEntry,
  Customer,
  InvoiceRecord,
  MedicalRecord,
  Pet,
  StaffMember,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";
import SearchableAutocomplete from "@/components/ui/SearchableAutocomplete";

interface CustomersPetsViewProps {
  customers: Customer[];
  medicalRecords: MedicalRecord[];
  invoices: InvoiceRecord[];
  cashflowEntries: CashflowEntry[];
  staff: StaffMember[];
  canEdit: boolean;
  canDelete: boolean;
  focusedCustomerId?: string | null;
  onClearFocusCustomer?: () => void;
  onNavigateToInvoice?: (invoiceId: string) => void;
  onNavigateToCashflow?: (cashflowId: string) => void;
  onCreateCustomer: (payload: {
    fullName: string;
    phone: string;
    zaloOrFb: string;
    address: string;
  }) => Promise<void>;
  onUpdateCustomer: (
    id: string,
    payload: { fullName: string; phone: string; zaloOrFb: string; address: string }
  ) => Promise<void>;
  onDeleteCustomer: (id: string) => Promise<void>;
  onCreatePet: (payload: {
    customerId: string;
    name: string;
    species: "dog" | "cat" | "other";
    breed: string;
    weightKg: number;
    allergies: string;
    photoFile?: File | null;
  }) => Promise<void>;
  onUpdatePet: (
    id: string,
    payload: {
      name: string;
      species: "dog" | "cat" | "other";
      breed: string;
      weightKg: number;
      allergies: string;
      photoFile?: File | null;
    }
  ) => Promise<void>;
  onDeletePet: (id: string) => Promise<void>;
  onCreateMedicalRecord: (payload: {
    customerId: string;
    petId: string;
    vetId: string;
    visitDate: string;
    recordType: "exam" | "vaccine" | "deworm" | "spa_note";
    symptoms: string;
    diagnosis: string;
    medicineOrVaccine: string;
    nextDueDate: string;
    notes: string;
  }) => Promise<void>;
  onDeleteMedicalRecord: (id: string) => Promise<void>;
}

export default function CustomersPetsView({
  customers,
  medicalRecords,
  invoices,
  cashflowEntries,
  staff,
  canEdit,
  canDelete,
  focusedCustomerId,
  onClearFocusCustomer,
  onNavigateToInvoice,
  onNavigateToCashflow,
  onCreateCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onCreatePet,
  onUpdatePet,
  onDeletePet,
  onCreateMedicalRecord,
  onDeleteMedicalRecord,
}: CustomersPetsViewProps) {
  const [query, setQuery] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState("all");
  const [onlyDebt, setOnlyDebt] = useState(false);
  const [medTypeFilter, setMedTypeFilter] = useState("all");
  const [medFromDate, setMedFromDate] = useState("");
  const [medToDate, setMedToDate] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    customers[0]?.id ?? ""
  );

  useEffect(() => {
    if (!focusedCustomerId) return;
    if (customers.some((c) => c.id === focusedCustomerId)) {
      setSelectedCustomerId(focusedCustomerId);
      onClearFocusCustomer?.();
    }
  }, [focusedCustomerId, customers, onClearFocusCustomer]);

  // Modals
  const [openCustomerModal, setOpenCustomerModal] = useState(false);
  const [openPetModal, setOpenPetModal] = useState(false);
  const [openMedicalModal, setOpenMedicalModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Customer form
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [cusName, setCusName] = useState("");
  const [cusPhone, setCusPhone] = useState("");
  const [cusZalo, setCusZalo] = useState("");
  const [cusAddress, setCusAddress] = useState("");

  // Pet form
  const [editingPetId, setEditingPetId] = useState<string | null>(null);
  const [petName, setPetName] = useState("");
  const [petSpecies, setPetSpecies] = useState<"dog" | "cat" | "other">("dog");
  const [petBreed, setPetBreed] = useState("");
  const [petWeight, setPetWeight] = useState("");
  const [petAllergies, setPetAllergies] = useState("");
  const [petPhotoFile, setPetPhotoFile] = useState<File | null>(null);

  // Medical record form
  const [medPetId, setMedPetId] = useState("");
  const [medVetId, setMedVetId] = useState(staff[0]?.id ?? "");
  const [medVisitDate, setMedVisitDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [medType, setMedType] = useState<
    "exam" | "vaccine" | "deworm" | "spa_note"
  >("vaccine");
  const [medSymptoms, setMedSymptoms] = useState("");
  const [medDiagnosis, setMedDiagnosis] = useState("");
  const [medMedicine, setMedMedicine] = useState("");
  const [medNextDue, setMedNextDue] = useState("");
  const [medNotes, setMedNotes] = useState("");

  const filtered = customers.filter((c) => {
    const matchQuery =
      c.fullName.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.includes(query) ||
      c.pets.some((p) => p.name.toLowerCase().includes(query.toLowerCase()));
    if (!matchQuery) return false;
    if (
      speciesFilter !== "all" &&
      !c.pets.some((p) => p.species === speciesFilter)
    )
      return false;
    if (onlyDebt && (c.debtAmount ?? 0) <= 0) return false;
    return true;
  });

  const selectedCustomer =
    customers.find((c) => c.id === selectedCustomerId) ?? filtered[0];

  const relatedRecords = medicalRecords.filter((r) => {
    if (
      !selectedCustomer ||
      !selectedCustomer.pets.some((pet) => pet.id === r.petId)
    )
      return false;
    if (medTypeFilter !== "all" && r.type !== medTypeFilter) return false;
    if (medFromDate && r.visitDateIso && r.visitDateIso < medFromDate)
      return false;
    if (medToDate && r.visitDateIso && r.visitDateIso > medToDate) return false;
    return true;
  });

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cusName.trim() || !cusPhone.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        fullName: cusName,
        phone: cusPhone,
        zaloOrFb: cusZalo,
        address: cusAddress,
      };
      if (editingCustomerId) {
        await onUpdateCustomer(editingCustomerId, payload);
      } else {
        await onCreateCustomer(payload);
      }
      setEditingCustomerId(null);
      setCusName("");
      setCusPhone("");
      setCusZalo("");
      setCusAddress("");
      setOpenCustomerModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddPet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !petName.trim()) return;
    setSubmitting(true);
    try {
      if (editingPetId) {
        await onUpdatePet(editingPetId, {
          name: petName,
          species: petSpecies,
          breed: petBreed,
          weightKg: Number(petWeight) || 0,
          allergies: petAllergies,
          photoFile: petPhotoFile,
        });
      } else {
        await onCreatePet({
          customerId: selectedCustomer.id,
          name: petName,
          species: petSpecies,
          breed: petBreed,
          weightKg: Number(petWeight) || 0,
          allergies: petAllergies,
          photoFile: petPhotoFile,
        });
      }
      setEditingPetId(null);
      setPetName("");
      setPetBreed("");
      setPetWeight("");
      setPetAllergies("");
      setPetPhotoFile(null);
      setOpenPetModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMedical = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const targetPetId = medPetId || selectedCustomer.pets[0]?.id;
    if (!targetPetId || !medDiagnosis.trim()) return;
    setSubmitting(true);
    try {
      await onCreateMedicalRecord({
        customerId: selectedCustomer.id,
        petId: targetPetId,
        vetId: medVetId,
        visitDate: medVisitDate,
        recordType: medType,
        symptoms: medSymptoms,
        diagnosis: medDiagnosis,
        medicineOrVaccine: medMedicine,
        nextDueDate: medNextDue,
        notes: medNotes,
      });
      setMedSymptoms("");
      setMedDiagnosis("");
      setMedMedicine("");
      setMedNextDue("");
      setMedNotes("");
      setOpenMedicalModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditPet = (pet: Pet) => {
    setEditingPetId(pet.id);
    setPetName(pet.name);
    setPetSpecies(pet.species);
    setPetBreed(pet.breed);
    setPetWeight(String(pet.weightKg || ""));
    setPetAllergies(pet.allergies ?? "");
    setPetPhotoFile(null);
    setOpenPetModal(true);
  };

  return (
    <div className="space-y-5 pb-44 lg:pb-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Khách hàng, Thú cưng & Sổ Bệnh án
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gõ tên khách, SĐT hoặc tên bé để tìm nhanh → bấm thanh Ghi Bệnh án
            cố định bên dưới.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchableAutocomplete
            className="flex-1 sm:w-72 sm:flex-none"
            options={customers.map((c) => ({
              id: c.id,
              label: c.fullName,
              subLabel: `${c.phone} • ${c.pets.map((p) => p.name).join(", ")}`,
              badge: `${c.pets.length} bé`,
              searchKeywords: `${c.phone} ${c.pets.map((p) => p.name).join(" ")}`,
            }))}
            value={selectedCustomer?.id ?? ""}
            onChange={(cid) => {
              if (cid) setSelectedCustomerId(cid);
            }}
            placeholder="Gõ tên chủ, SĐT hoặc tên bé..."
          />
          <button
            onClick={() => setOpenCustomerModal(true)}
            className="btn-press inline-flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <UserPlus className="h-4 w-4" />
            Thêm khách
          </button>
        </div>
      </div>

      {/* Bộ lọc thuộc tính khách hàng */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <select
          value={speciesFilter}
          onChange={(e) => setSpeciesFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="all">Mọi loài thú cưng</option>
          <option value="dog">🐶 Chỉ khách nuôi Chó</option>
          <option value="cat">🐱 Chỉ khách nuôi Mèo</option>
        </select>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={onlyDebt}
            onChange={(e) => setOnlyDebt(e.target.checked)}
          />
          Chỉ khách đang có công nợ
        </label>
        <span className="ml-auto text-xs text-slate-500">
          Hiển thị <strong>{filtered.length}</strong> khách hàng
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Danh sách chủ nuôi */}
        <div className="space-y-3 lg:col-span-5">
          {filtered.map((customer) => (
            <button
              key={customer.id}
              onClick={() => setSelectedCustomerId(customer.id)}
              className={`card-interactive w-full rounded-2xl border p-4 text-left ${
                selectedCustomer?.id === customer.id
                  ? "border-blue-500 bg-blue-50/60 ring-1 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {customer.fullName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {customer.phone} • {customer.zaloOrFb}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {customer.pets.length} bé
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2 text-[11px] dark:border-slate-800">
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  Đã mua: {formatVnd(customer.totalSpent)}
                </span>
                {(customer.debtAmount ?? 0) > 0 && (
                  <span className="whitespace-nowrap rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                    Nợ: {formatVnd(customer.debtAmount ?? 0)}
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {customer.pets.map((pet) => (
                  <span
                    key={pet.id}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {pet.species === "dog" ? "🐶" : "🐱"} {pet.name} ({pet.breed}
                    )
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* Chi tiết thú cưng & bệnh án */}
        <div className="space-y-4 lg:col-span-7">
          {selectedCustomer ? (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {selectedCustomer.fullName}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {selectedCustomer.phone} • {selectedCustomer.zaloOrFb}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingPetId(null);
                        setPetName("");
                        setPetBreed("");
                        setPetWeight("");
                        setPetAllergies("");
                        setOpenPetModal(true);
                      }}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                    >
                      <PawPrint className="h-3.5 w-3.5" />+ Thêm thú cưng
                    </button>
                    {canEdit && (
                      <button
                        onClick={() => {
                          setEditingCustomerId(selectedCustomer.id);
                          setCusName(selectedCustomer.fullName);
                          setCusPhone(selectedCustomer.phone);
                          setCusZalo(selectedCustomer.zaloOrFb);
                          setCusAddress(selectedCustomer.address ?? "");
                          setOpenCustomerModal(true);
                        }}
                        className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:text-blue-600 dark:border-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => onDeleteCustomer(selectedCustomer.id)}
                        className="rounded-xl border border-slate-200 p-1.5 text-rose-500 hover:bg-rose-50 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Thông tin tài chính khách hàng: Tổng tiền đã mua & Công nợ */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-blue-50/70 px-3.5 py-2.5 dark:bg-blue-950/40">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tổng tiền đã mua ({selectedCustomer.totalVisits} đơn)
                    </p>
                    <p className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                      {formatVnd(selectedCustomer.totalSpent)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-rose-50/70 px-3.5 py-2.5 dark:bg-rose-950/30">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Công nợ hiện tại
                    </p>
                    <p
                      className={`text-base font-extrabold ${
                        (selectedCustomer.debtAmount ?? 0) > 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {formatVnd(selectedCustomer.debtAmount ?? 0)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {selectedCustomer.pets.map((pet) => (
                    <div
                      key={pet.id}
                      className="card-interactive flex gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      {pet.photoUrl ? (
                        <img
                          src={pet.photoUrl}
                          alt={pet.name}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-blue-100/70 text-2xl dark:bg-blue-950/70">
                          {pet.species === "dog" ? "🐶" : "🐱"}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-bold text-slate-900 dark:text-white">
                            {pet.name}
                          </p>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {pet.weightKg} kg
                            </span>
                            {canEdit && (
                              <button
                                onClick={() => openEditPet(pet)}
                                className="rounded p-1 text-slate-400 hover:text-blue-600"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => onDeletePet(pet.id)}
                                className="rounded p-1 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                          {pet.breed}
                        </p>
                        {pet.allergies && (
                          <p className="mt-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            Dị ứng: {pet.allergies}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-violet-700 dark:text-violet-300">
                          <Syringe className="h-3 w-3" />
                          Tái chủng: {pet.nextVaccineDate ?? "Theo sổ bệnh án"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lịch sử Hóa đơn, Sản phẩm đã mua & Liên kết Sổ quỹ */}
              {(() => {
                const customerInvoices = invoices.filter(
                  (inv) => inv.customerId === selectedCustomer.id
                );
                const customerCashflows = cashflowEntries.filter(
                  (cf) => cf.customerId === selectedCustomer.id
                );
                const cashflowByInvoice = new Map(
                  customerCashflows
                    .filter((cf) => Boolean(cf.invoiceId))
                    .map((cf) => [cf.invoiceId!, cf])
                );
                const standaloneCashflows = customerCashflows.filter(
                  (cf) => !cf.invoiceId
                );

                return (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Receipt className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          Lịch sử Hóa đơn & Hàng hóa đã mua ({customerInvoices.length})
                        </h4>
                      </div>
                      <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                        Tổng: {formatVnd(selectedCustomer.totalSpent)}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {customerInvoices.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Khách hàng này chưa có hóa đơn mua hàng hay khám bệnh nào.
                        </p>
                      ) : (
                        customerInvoices.map((inv) => {
                          const linkedCf = cashflowByInvoice.get(inv.id);
                          return (
                            <div
                              key={inv.id}
                              className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToInvoice?.(inv.id)}
                                    className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline dark:text-blue-400"
                                  >
                                    {inv.invoiceCode}
                                    <ExternalLink className="h-3 w-3" />
                                  </button>
                                  <span className="text-slate-500">
                                    • {inv.createdAt}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      inv.status === "paid"
                                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                    }`}
                                  >
                                    {inv.status === "paid"
                                      ? "Đã thanh toán"
                                      : inv.docType === "order"
                                      ? "Đơn đặt"
                                      : "Ghi nợ"}
                                  </span>
                                </div>
                                <span className="font-extrabold text-slate-900 dark:text-white">
                                  {formatVnd(inv.totalAmount)}
                                </span>
                              </div>

                              {/* Danh sách sản phẩm / dịch vụ khách đã mua trong hóa đơn */}
                              <div className="mt-2 space-y-1 border-t border-slate-200/70 pt-2 dark:border-slate-700/70">
                                {inv.items.map((it, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-300"
                                  >
                                    <span className="truncate">
                                      • {it.itemName}{" "}
                                      <strong className="text-slate-500">
                                        x{it.qty}
                                      </strong>
                                    </span>
                                    <span className="whitespace-nowrap font-semibold">
                                      {formatVnd(it.lineTotal)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {/* Nút liên kết sang Hóa đơn & Sổ quỹ */}
                              <div className="mt-2 flex flex-wrap items-center gap-2 pt-1">
                                {onNavigateToInvoice && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToInvoice(inv.id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                                  >
                                    <Receipt className="h-3 w-3" />
                                    Mở Hóa đơn
                                  </button>
                                )}
                                {linkedCf && onNavigateToCashflow && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onNavigateToCashflow(linkedCf.id)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                                  >
                                    <Wallet className="h-3 w-3" />
                                    Xem Phiếu thu Sổ quỹ
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}

                      {standaloneCashflows.length > 0 && (
                        <div className="space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <p className="text-[11px] font-bold text-slate-500">
                            Phiếu thu công nợ / giao dịch Sổ quỹ khác:
                          </p>
                          {standaloneCashflows.map((cf) => (
                            <div
                              key={cf.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50/60 px-3 py-2 text-xs dark:bg-emerald-950/30"
                            >
                              <span className="truncate text-slate-700 dark:text-slate-300">
                                {cf.entryDate} • {cf.description}
                              </span>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  +{formatVnd(cf.amount)}
                                </span>
                                {onNavigateToCashflow && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToCashflow(cf.id)}
                                    className="text-[11px] font-bold text-blue-600 hover:underline dark:text-blue-400"
                                  >
                                    Sổ quỹ →
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Sổ bệnh án & Tiêm phòng */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileHeart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <h4 className="font-semibold text-slate-900 dark:text-white">
                      Lịch sử khám bệnh & Tiêm phòng
                    </h4>
                  </div>
                  {selectedCustomer.pets.length > 0 && (
                    <button
                      onClick={() => {
                        setMedPetId(selectedCustomer.pets[0].id);
                        setOpenMedicalModal(true);
                      }}
                      className="btn-press inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Ghi bệnh án / Tiêm
                    </button>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3 dark:border-slate-800">
                  <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                      Loại bệnh án
                    </label>
                    <select
                      value={medTypeFilter}
                      onChange={(e) => setMedTypeFilter(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="all">Mọi loại bệnh án</option>
                      <option value="vaccine">Tiêm Vaccine</option>
                      <option value="exam">Khám & Điều trị</option>
                      <option value="deworm">Tẩy giun / Ve</option>
                      <option value="spa_note">Spa / Cắt tỉa</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                      Khám từ ngày
                    </label>
                    <input
                      type="date"
                      value={medFromDate}
                      onChange={(e) => setMedFromDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                      Đến ngày
                    </label>
                    <input
                      type="date"
                      value={medToDate}
                      onChange={(e) => setMedToDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  {relatedRecords.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Chưa có bệnh án nào được ghi nhận cho khách hàng này.
                    </p>
                  ) : (
                    relatedRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Bé {rec.petName} • {rec.visitDate}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              {rec.vetName}
                            </span>
                            {canDelete && (
                              <button
                                onClick={() => onDeleteMedicalRecord(rec.id)}
                                className="rounded p-1 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        {rec.symptoms && (
                          <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                            <strong>Tình trạng / Triệu chứng:</strong>{" "}
                            {rec.symptoms}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                          <strong>Chẩn đoán / Nội dung:</strong> {rec.diagnosis}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                          <strong>Thuốc / Vaccine:</strong>{" "}
                          {rec.medicineOrVaccine}
                        </p>
                        {rec.nextDueDate && (
                          <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Hẹn tái khám / nhắc lại: {rec.nextDueDate}
                          </p>
                        )}
                        {rec.notes && (
                          <p className="mt-1 text-[11px] italic text-slate-500 dark:text-slate-400">
                            Ghi chú: {rec.notes}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Chọn một khách hàng để xem hồ sơ thú cưng và bệnh án.
            </div>
          )}
        </div>
      </div>

      {/* Modal 1: Thêm Khách hàng mới */}
      <SpringModal
        open={openCustomerModal}
        onClose={() => setOpenCustomerModal(false)}
        title="Thêm khách hàng (Chủ nuôi) mới"
      >
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Họ tên chủ nuôi *
            </label>
            <input
              required
              value={cusName}
              onChange={(e) => setCusName(e.target.value)}
              placeholder="VD: Chị Lan Anh"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số điện thoại *
              </label>
              <input
                required
                value={cusPhone}
                onChange={(e) => setCusPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Zalo / Facebook
              </label>
              <input
                value={cusZalo}
                onChange={(e) => setCusZalo(e.target.value)}
                placeholder="Zalo: Lan Anh"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Địa chỉ
            </label>
            <input
              value={cusAddress}
              onChange={(e) => setCusAddress(e.target.value)}
              placeholder="Quận / Phường..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Đang lưu..." : "Lưu khách hàng mới"}
          </button>
        </form>
      </SpringModal>

      {/* Modal 2: Thêm Thú cưng + Upload ảnh */}
      <SpringModal
        open={openPetModal}
        onClose={() => setOpenPetModal(false)}
        title={`Thêm thú cưng cho ${selectedCustomer?.fullName ?? ""}`}
      >
        <form onSubmit={handleAddPet} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên bé *
              </label>
              <input
                required
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="VD: Bơ"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Loài
              </label>
              <select
                value={petSpecies}
                onChange={(e) =>
                  setPetSpecies(e.target.value as "dog" | "cat" | "other")
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="dog">🐶 Chó</option>
                <option value="cat">🐱 Mèo</option>
                <option value="other">🐾 Khác</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giống
              </label>
              <input
                value={petBreed}
                onChange={(e) => setPetBreed(e.target.value)}
                placeholder="VD: Corgi, Poodle..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Cân nặng (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={petWeight}
                onChange={(e) => setPetWeight(e.target.value)}
                placeholder="4.5"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tiền sử dị ứng / Lưu ý
            </label>
            <input
              value={petAllergies}
              onChange={(e) => setPetAllergies(e.target.value)}
              placeholder="VD: Dị ứng sữa bò, sợ máy sấy..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 p-3 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
              <Camera className="h-4 w-4" />
              {petPhotoFile
                ? `Đã chọn ảnh: ${petPhotoFile.name}`
                : "Chọn / Chụp ảnh bé (lưu Supabase Storage)"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setPetPhotoFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Đang tải ảnh & lưu..." : "Lưu hồ sơ thú cưng"}
          </button>
        </form>
      </SpringModal>

      {/* Modal 3: Ghi Bệnh án / Sổ tiêm phòng (Tự động tạo nhắc hẹn) */}
      <SpringModal
        open={openMedicalModal}
        onClose={() => setOpenMedicalModal(false)}
        title="Ghi Bệnh án / Tiêm phòng & Tự tạo Nhắc hẹn"
      >
        <form onSubmit={handleAddMedical} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Chọn thú cưng
              </label>
              <select
                value={medPetId}
                onChange={(e) => setMedPetId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {(selectedCustomer?.pets ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.breed})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Loại hồ sơ
              </label>
              <select
                value={medType}
                onChange={(e) =>
                  setMedType(
                    e.target.value as "exam" | "vaccine" | "deworm" | "spa_note"
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="vaccine">Tiêm Vaccine</option>
                <option value="exam">Khám & Điều trị</option>
                <option value="deworm">Tẩy giun / Ve rận</option>
                <option value="spa_note">Ghi chú Spa / Cắt tỉa</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Bác sĩ / Nhân viên phụ trách
            </label>
            <select
              value={medVetId}
              onChange={(e) => setMedVetId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Mô tả tình trạng bệnh / Triệu chứng
            </label>
            <textarea
              rows={2}
              value={medSymptoms}
              onChange={(e) => setMedSymptoms(e.target.value)}
              placeholder="VD: Bỏ ăn 2 ngày, nôn dịch vàng, sốt 39.5 độ..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chẩn đoán / Kết luận *
            </label>
            <input
              required
              value={medDiagnosis}
              onChange={(e) => setMedDiagnosis(e.target.value)}
              placeholder="VD: Sức khỏe tốt, đủ điều kiện tiêm phòng mũi 2"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Thuốc / Loại Vaccine đã dùng
            </label>
            <input
              value={medMedicine}
              onChange={(e) => setMedMedicine(e.target.value)}
              placeholder="VD: Vaccine Vanguard Plus 5/L4"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ngày chích / khám *
              </label>
              <input
                type="date"
                required
                value={medVisitDate}
                onChange={(e) => setMedVisitDate(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="min-w-0">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ngày tái khám / tái chủng
              </label>
              <input
                type="date"
                value={medNextDue}
                onChange={(e) => setMedNextDue(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ghi chú thêm (phản ứng sau tiêm, dặn dò chủ nuôi...)
            </label>
            <textarea
              rows={2}
              value={medNotes}
              onChange={(e) => setMedNotes(e.target.value)}
              placeholder="VD: Kiêng tắm 7 ngày sau tiêm vaccine..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Đang lưu..." : "Lưu bệnh án & Tạo lịch nhắc"}
          </button>
        </form>
      </SpringModal>

      {/* THANH CỐ ĐỊNH DƯỚI ĐÁY CHO BÁC SĨ: GHI NHANH BỆNH ÁN & LỊCH SỬ VACCINE */}
      {selectedCustomer && (
        <div className="bottom-above-nav fixed inset-x-0 z-30 px-3 lg:left-64 lg:px-8">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-2xl border border-violet-500/30 bg-slate-900/95 px-4 py-3 text-white shadow-xl backdrop-blur-md">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                <FileHeart className="mr-1.5 inline h-4 w-4 text-violet-400" />
                {selectedCustomer.fullName}
                {selectedCustomer.pets.length > 0
                  ? ` (${selectedCustomer.pets.map((p) => p.name).join(", ")})`
                  : " (Chưa có thú cưng)"}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                Chọn nhanh khách / bé ở trên để ghi Bệnh án, lịch sử Vaccine &
                tái khám
              </p>
            </div>
            <button
              disabled={selectedCustomer.pets.length === 0}
              onClick={() => {
                setMedPetId(selectedCustomer.pets[0]?.id ?? "");
                setOpenMedicalModal(true);
              }}
              className="btn-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-40"
            >
              <Syringe className="h-4 w-4" />+ Ghi Bệnh án / Vaccine
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
