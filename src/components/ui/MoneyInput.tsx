"use client";

import { formatNumberDots } from "@/data/mockData";

interface MoneyInputProps {
  value: number;
  onValueChange: (val: number) => void;
  placeholder?: string;
  className?: string;
  min?: number;
  max?: number;
  required?: boolean;
  allowEmptyZero?: boolean;
}

/**
 * Ô nhập tiền tệ tự động hiển thị dấu chấm phân cách hàng nghìn (VD: 150.000)
 */
export default function MoneyInput({
  value,
  onValueChange,
  placeholder = "0",
  className = "",
  min = 0,
  max,
  required,
  allowEmptyZero = false,
}: MoneyInputProps) {
  const display =
    allowEmptyZero && (!value || value === 0) ? "" : formatNumberDots(value);

  return (
    <input
      type="text"
      inputMode="numeric"
      required={required}
      value={display}
      placeholder={placeholder}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^\d]/g, "");
        let parsed = digits ? parseInt(digits, 10) : 0;
        if (parsed < min) parsed = min;
        if (max !== undefined && parsed > max) parsed = max;
        onValueChange(parsed);
      }}
      className={className}
    />
  );
}
