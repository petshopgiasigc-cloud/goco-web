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
import { AnimatedNumber } from "@/components/ui/MotionPrimitives";

export default function ReportsView() {
  const latest = MONTHLY_REPORTS[MONTHLY_REPORTS.length - 1];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Báo cáo Doanh thu, Khách quay lại & Chi phí Quảng cáo
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Theo dõi hiệu quả chăm sóc khách cũ giúp tăng tỉ lệ quay lại và giảm
          dần chi phí chạy quảng cáo hằng tháng.
        </p>
      </div>

      {/* 3 thẻ tóm tắt tháng hiện tại */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tỉ lệ khách quay lại ({latest.month})
          </p>
          <p className="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">
            <AnimatedNumber value={latest.returnRate} suffix="%" />
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            Tăng từ 31% (T7) → 72% (T12)
          </p>
        </div>
        <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Doanh thu tháng {latest.month}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
            <AnimatedNumber value={latest.revenueMillion} suffix="tr" />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {latest.appointments} lượt khám, spa & mua hàng
          </p>
        </div>
        <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Chi phí quảng cáo ({latest.month})
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            <AnimatedNumber
              value={latest.adSpendMillion}
              suffix="tr"
              decimals={1}
            />
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            Tiết kiệm -76% chi phí Ads so với T7
          </p>
        </div>
      </div>

      {/* 2 biểu đồ Recharts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
            Tỉ lệ khách quay lại theo tháng (%)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_REPORTS}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#94a3b8"
                  opacity={0.25}
                />
                <XAxis dataKey="month" fontSize={12} stroke="#94a3b8" />
                <YAxis unit="%" fontSize={12} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #334155",
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    color: "#f8fafc",
                  }}
                  formatter={(val) => [`${val}%`, "Khách quay lại"]}
                />
                <Bar
                  dataKey="returnRate"
                  fill="#2563eb"
                  radius={[8, 8, 0, 0]}
                  animationDuration={800}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
            Chi phí quảng cáo theo tháng (triệu VNĐ)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_REPORTS}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#94a3b8"
                  opacity={0.25}
                />
                <XAxis dataKey="month" fontSize={12} stroke="#94a3b8" />
                <YAxis unit="tr" fontSize={12} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #334155",
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    color: "#f8fafc",
                  }}
                  formatter={(val) => [`${val} triệu`, "Chi phí Ads"]}
                />
                <Bar
                  dataKey="adSpendMillion"
                  fill="#f43f5e"
                  radius={[8, 8, 0, 0]}
                  animationDuration={800}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
