"use client";

import { useState } from "react";
import { FileHeart, Search, Syringe, User } from "lucide-react";
import { Customer, MedicalRecord } from "@/types/database";
import { formatVnd } from "@/data/mockData";

interface CustomersPetsViewProps {
  customers: Customer[];
  medicalRecords: MedicalRecord[];
}

export default function CustomersPetsView({
  customers,
  medicalRecords,
}: CustomersPetsViewProps) {
  const [query, setQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    customers[0]?.id ?? ""
  );

  const filtered = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.includes(query) ||
      c.pets.some((p) => p.name.toLowerCase().includes(query.toLowerCase()))
  );

  const selectedCustomer =
    customers.find((c) => c.id === selectedCustomerId) ?? filtered[0];

  const relatedRecords = medicalRecords.filter(
    (r) =>
      selectedCustomer &&
      selectedCustomer.pets.some((pet) => pet.id === r.petId)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Khách hàng, Thú cưng & Bệnh án
          </h2>
          <p className="text-sm text-slate-500">
            Lưu thông tin chủ nuôi, cân nặng, dị ứng, lịch sử khám bệnh và mũi
            tiêm phòng của từng bé.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên chủ, SĐT, tên bé..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Danh sách chủ nuôi */}
        <div className="space-y-3 lg:col-span-5">
          {filtered.map((customer) => (
            <button
              key={customer.id}
              onClick={() => setSelectedCustomerId(customer.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selectedCustomer?.id === customer.id
                  ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500/30"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">
                      {customer.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {customer.phone} • {customer.zaloOrFb}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {customer.totalVisits} lượt
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {customer.pets.map((pet) => (
                  <span
                    key={pet.id}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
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
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedCustomer.fullName}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {selectedCustomer.phone} • {selectedCustomer.zaloOrFb}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Tổng chi tiêu</p>
                    <p className="text-lg font-bold text-blue-600">
                      {formatVnd(selectedCustomer.totalSpent)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {selectedCustomer.pets.map((pet) => (
                    <div
                      key={pet.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-slate-900">
                          {pet.species === "dog" ? "🐶" : "🐱"} {pet.name}
                        </p>
                        <span className="text-xs font-medium text-slate-500">
                          {pet.weightKg} kg
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Giống: {pet.breed} • {pet.ageText}
                      </p>
                      {pet.allergies && (
                        <p className="mt-1.5 rounded-md bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700">
                          Lưu ý dị ứng: {pet.allergies}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-violet-700">
                        <Syringe className="h-3.5 w-3.5" />
                        Tái chủng dự kiến: {pet.nextVaccineDate ?? "Chưa đặt"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sổ bệnh án & Tiêm phòng */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2">
                  <FileHeart className="h-5 w-5 text-blue-600" />
                  <h4 className="font-semibold text-slate-900">
                    Lịch sử khám bệnh & Tiêm phòng
                  </h4>
                </div>
                <div className="mt-4 space-y-3">
                  {relatedRecords.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Chưa có bệnh án nào được ghi nhận cho khách hàng này.
                    </p>
                  ) : (
                    relatedRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            Bé {rec.petName} • {rec.visitDate}
                          </span>
                          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                            {rec.vetName}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700">
                          <strong>Chẩn đoán / Nội dung:</strong> {rec.diagnosis}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-700">
                          <strong>Thuốc / Vaccine:</strong>{" "}
                          {rec.medicineOrVaccine}
                        </p>
                        {rec.nextDueDate && (
                          <p className="mt-1 text-xs font-semibold text-amber-700">
                            Hẹn tái khám / nhắc lại: {rec.nextDueDate}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Chọn một khách hàng để xem hồ sơ thú cưng và bệnh án.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
