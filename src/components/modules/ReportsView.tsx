"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MONTHLY_REPORTS } from "@/data/mockData";

export default function ReportsView() {
  const latest = MONTHLY_REPORTS[MONTHLY_REPORTS.length - 1];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Báo cáo Doanh thu, Khách quay lại & Chi phí Quảng cáo
        </h2>
        <p className="text-sm text-slate-500">
          Theo dõi hiệu quả chăm sóc khách cũ giúp tăng tỉ lệ quay lại và giảm
          dần chi phí chạy quảng cáo hằng tháng.
        </p>
      </div>

      {/* 3 thẻ tóm tắt tháng hiện tại */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Tỉ lệ khách quay lại ({latest.month})
          </p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {latest.returnRate}%
          </p>
          <p className="mt-1 text-xs text-emerald-600">
            Tăng từ 31% (T7) → 72% (T12)
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Doanh thu tháng {latest.month}
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {latest.revenueMillion}tr
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latest.appointments} lượt khám, spa & mua hàng
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Chi phí quảng cáo ({latest.month})
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {latest.adSpendMillion}tr
          </p>
          <p className="mt-1 text-xs text-emerald-600">
            Tiết kiệm -76% chi phí Ads so với T7
          </p>
        </div>
      </div>

      {/* 2 biểu đồ Recharts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-sm font-bold text-slate-900">
            Tỉ lệ khách quay lại theo tháng (%)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_REPORTS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis unit="%" fontSize={12} />
                <Tooltip formatter={(val) => [`${val}%`, "Khách quay lại"]} />
                <Bar
                  dataKey="returnRate"
                  fill="#2563eb"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-sm font-bold text-slate-900">
            Chi phí quảng cáo theo tháng (triệu VNĐ)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_REPORTS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis unit="tr" fontSize={12} />
                <Tooltip formatter={(val) => [`${val} triệu`, "Chi phí Ads"]} />
                <Bar
                  dataKey="adSpendMillion"
                  fill="#f43f5e"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
