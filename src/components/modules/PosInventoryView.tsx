"use client";

import { useState } from "react";
import { Minus, Plus, Receipt, ShoppingBag } from "lucide-react";
import { Product } from "@/types/database";
import { formatVnd } from "@/data/mockData";

interface PosInventoryViewProps {
  products: Product[];
  onCheckout: (cart: Record<string, number>, discountPercent: number) => void;
}

export default function PosInventoryView({
  products,
  onCheckout,
}: PosInventoryViewProps) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [discountPercent, setDiscountPercent] = useState(0);

  const updateQty = (productId: string, delta: number, maxStock: number) => {
    setCart((prev) => {
      const next = (prev[productId] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      if (next > maxStock) return prev;
      return { ...prev, [productId]: next };
    });
  };

  const cartItems = Object.entries(cart)
    .map(([id, qty]) => {
      const product = products.find((p) => p.id === id);
      return product ? { product, qty } : null;
    })
    .filter(Boolean) as { product: Product; qty: number }[];

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.sellPrice * item.qty,
    0
  );
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const total = subtotal - discountAmount;

  const handlePay = () => {
    if (cartItems.length === 0) return;
    onCheckout(cart, discountPercent);
    setCart({});
    setDiscountPercent(0);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Bán hàng Petshop (POS) & Tồn kho
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Chọn thức ăn, phụ kiện, thuốc thú y để tính tiền nhanh và tự động trừ
          số lượng tồn kho.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Danh sách sản phẩm */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {products.map((product) => {
            const isLow = product.stockQty <= product.lowStockThreshold;
            const inCart = cart[product.id] ?? 0;
            return (
              <div
                key={product.id}
                className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {product.sku}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isLow
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      Kho: {product.stockQty} {product.unit}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-base font-bold text-blue-600 dark:text-blue-400">
                    {formatVnd(product.sellPrice)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  {inCart > 0 ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateQty(product.id, -1, product.stockQty)
                        }
                        className="btn-press rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">
                        {inCart}
                      </span>
                      <button
                        onClick={() =>
                          updateQty(product.id, 1, product.stockQty)
                        }
                        className="btn-press rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={product.stockQty <= 0}
                      onClick={() => updateQty(product.id, 1, product.stockQty)}
                      className="btn-press inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Thêm vào hóa đơn
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Hóa đơn thanh toán */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Receipt className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="font-bold text-slate-900 dark:text-white">
                Hóa đơn hiện tại
              </h3>
            </div>

            <div className="mt-4 space-y-3">
              {cartItems.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  Chưa có sản phẩm nào trong giỏ hàng.
                </p>
              ) : (
                cartItems.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-100">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {qty} x {formatVnd(product.sellPrice)}
                      </p>
                    </div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatVnd(product.sellPrice * qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">
                  Tạm tính
                </span>
                <span className="font-medium">{formatVnd(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">
                  Mã giảm giá (%)
                </span>
                <select
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value={0}>Không áp dụng (0%)</option>
                  <option value={10}>VACCINE10 (-10%)</option>
                  <option value={15}>GOCOPET15 (-15%)</option>
                  <option value={20}>SPA20 (-20%)</option>
                </select>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Giảm trừ</span>
                  <span>-{formatVnd(discountAmount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                <span>Tổng thanh toán</span>
                <span className="text-blue-600 dark:text-blue-400">
                  {formatVnd(total)}
                </span>
              </div>
            </div>

            <button
              disabled={cartItems.length === 0}
              onClick={handlePay}
              className="btn-press mt-5 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-40"
            >
              Thanh toán & Trừ tồn kho
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
