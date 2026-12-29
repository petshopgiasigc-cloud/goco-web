import {
  PrescriptionTemplate,
  Product,
  ServiceItem,
} from "@/types/database";

export interface WeightRange {
  min: number;
  max: number;
}

const WEIGHT_SUFFIX_RE =
  /\s*\(\s*(?:(?:<\s*[\d.,]+|>\s*[\d.,]+|[\d.,]+\s*-\s*[\d.,]+)\s*kg)\s*\)\s*$/i;

/** Tách tên gốc và khoảng cân nặng từ tên dịch vụ, VD: "GC Cefotaxime (2-4kg)" */
export function parseServiceWeightInfo(name: string): {
  baseName: string;
  range: WeightRange | null;
} {
  const match = name.match(
    /\(\s*(<\s*[\d.,]+|>\s*[\d.,]+|[\d.,]+\s*-\s*[\d.,]+)\s*kg\s*\)\s*$/i
  );
  if (!match) return { baseName: name.trim(), range: null };

  const rawExpr = match[1].replace(/,/g, ".").replace(/\s+/g, "");
  const baseName = name.replace(WEIGHT_SUFFIX_RE, "").trim();

  if (rawExpr.startsWith("<")) {
    const max = parseFloat(rawExpr.slice(1));
    if (!Number.isNaN(max)) return { baseName, range: { min: 0, max } };
  } else if (rawExpr.startsWith(">")) {
    const min = parseFloat(rawExpr.slice(1));
    if (!Number.isNaN(min)) return { baseName, range: { min, max: 999 } };
  } else if (rawExpr.includes("-")) {
    const [a, b] = rawExpr.split("-").map(parseFloat);
    if (!Number.isNaN(a) && !Number.isNaN(b)) {
      return { baseName, range: { min: a, max: b } };
    }
  }
  return { baseName: name.trim(), range: null };
}

/** Danh sách tên thuốc/dịch vụ gốc có chia nhiều mức cân nặng */
export function getWeightGroupedBaseServices(services: ServiceItem[]): {
  baseName: string;
  category: ServiceItem["category"];
  count: number;
  minPrice: number;
  maxPrice: number;
}[] {
  const map = new Map<
    string,
    { category: ServiceItem["category"]; prices: number[]; count: number }
  >();
  for (const s of services) {
    const { baseName, range } = parseServiceWeightInfo(s.name);
    if (!range) continue;
    const key = baseName.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      existing.prices.push(s.price);
    } else {
      map.set(key, {
        category: s.category,
        prices: [s.price],
        count: 1,
      });
    }
  }

  // Giữ đúng chữ hoa/thường đẹp của tên gốc đầu tiên
  const displayNames = new Map<string, string>();
  for (const s of services) {
    const { baseName, range } = parseServiceWeightInfo(s.name);
    if (range && !displayNames.has(baseName.toLowerCase())) {
      displayNames.set(baseName.toLowerCase(), baseName);
    }
  }

  return Array.from(map.entries())
    .map(([key, info]) => ({
      baseName: displayNames.get(key) ?? key,
      category: info.category,
      count: info.count,
      minPrice: Math.min(...info.prices),
      maxPrice: Math.max(...info.prices),
    }))
    .sort((a, b) => a.baseName.localeCompare(b.baseName, "vi"));
}

/** Tìm đúng dịch vụ khớp cân nặng của bé nhất theo tên gốc */
export function matchServiceByWeight(
  services: ServiceItem[],
  baseName: string,
  weightKg: number
): ServiceItem | undefined {
  const target = baseName.trim().toLowerCase();
  const candidates: { svc: ServiceItem; range: WeightRange }[] = [];

  for (const s of services) {
    const parsed = parseServiceWeightInfo(s.name);
    if (parsed.baseName.toLowerCase() === target && parsed.range) {
      candidates.push({ svc: s, range: parsed.range });
    }
  }

  if (candidates.length === 0) {
    return services.find(
      (s) => s.name.trim().toLowerCase() === target
    );
  }

  // Sắp xếp theo min tăng dần
  candidates.sort((a, b) => a.range.min - b.range.min);

  const w = Math.max(0.1, weightKg || 2);

  // 1. Khớp chính xác trong khoảng [min, max]
  const exact = candidates.find((c) => w >= c.range.min && w <= c.range.max);
  if (exact) return exact.svc;

  // 2. Nếu rơi vào khe hở giữa 2 mức (VD: 4.95kg giữa 2-4.9 và 5-9.9), chọn mức gần nhất
  let best = candidates[0];
  let bestDist = Infinity;
  for (const c of candidates) {
    const dist =
      w < c.range.min
        ? c.range.min - w
        : w > c.range.max
        ? w - c.range.max
        : 0;
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best.svc;
}

export interface ResolvedPrescriptionLine {
  id: string;
  itemType: "service" | "product";
  refId: string;
  itemName: string;
  unitPrice: number;
  qty: number;
  currentStock?: number;
}

/** Giải mã toàn bộ Toa thuốc mẫu thành danh sách dòng hàng khớp cân nặng của bé */
export function resolvePrescriptionTemplate(
  template: PrescriptionTemplate,
  weightKg: number,
  services: ServiceItem[],
  products: Product[]
): ResolvedPrescriptionLine[] {
  const result: ResolvedPrescriptionLine[] = [];

  for (const item of template.items) {
    if (item.itemType === "service_group") {
      const matched = matchServiceByWeight(services, item.baseName, weightKg);
      if (matched) {
        result.push({
          id: `svc-${matched.id}`,
          itemType: "service",
          refId: matched.id,
          itemName: matched.name,
          unitPrice: matched.price,
          qty: item.qty || 1,
        });
      }
    } else if (item.itemType === "service") {
      const svc =
        (item.refId ? services.find((s) => s.id === item.refId) : undefined) ??
        services.find(
          (s) => s.name.trim().toLowerCase() === item.baseName.trim().toLowerCase()
        );
      if (svc) {
        result.push({
          id: `svc-${svc.id}`,
          itemType: "service",
          refId: svc.id,
          itemName: svc.name,
          unitPrice: svc.price,
          qty: item.qty || 1,
        });
      }
    } else if (item.itemType === "product") {
      const prod =
        (item.refId ? products.find((p) => p.id === item.refId) : undefined) ??
        products.find(
          (p) => p.name.trim().toLowerCase() === item.baseName.trim().toLowerCase()
        );
      if (prod) {
        result.push({
          id: `prod-${prod.id}`,
          itemType: "product",
          refId: prod.id,
          itemName: prod.name,
          unitPrice: prod.sellPrice,
          qty: item.qty || 1,
          currentStock: prod.stockQty,
        });
      }
    }
  }

  return result;
}
