import type { SupabaseClient } from "@supabase/supabase-js";
import {
  Appointment,
  BoardingRoom,
  CashflowEntry,
  Customer,
  CustomerPackage,
  InvoiceRecord,
  InventoryLogItem,
  MedicalRecord,
  PrescriptionTemplate,
  PrescriptionTemplateItem,
  Product,
  ProductBatch,
  PurchaseOrderRecord,
  ReminderItem,
  RolePermission,
  ServiceItem,
  ShopSettings,
  SpaStyleItem,
  StaffMember,
  StaffRole,
  Supplier,
} from "@/types/database";

export interface GocopetSnapshot {
  staff: StaffMember[];
  services: ServiceItem[];
  appointments: Appointment[];
  customers: Customer[];
  medicalRecords: MedicalRecord[];
  rooms: BoardingRoom[];
  products: Product[];
  suppliers: Supplier[];
  batches: ProductBatch[];
  purchaseOrders: PurchaseOrderRecord[];
  inventoryLogs: InventoryLogItem[];
  cashflowEntries: CashflowEntry[];
  reminders: ReminderItem[];
  invoices: InvoiceRecord[];
  packages: CustomerPackage[];
  spaStyles: SpaStyleItem[];
  prescriptionTemplates: PrescriptionTemplate[];
  rolePermissions: RolePermission[];
  shopSettings: ShopSettings;
  currentUserRole: StaffRole;
}

function formatDateVi(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN");
}

function toIsoDate(iso?: string | null): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return iso.slice(0, 10);
}

function normalizeTimeSlot(timeStr?: string | null): string {
  if (!timeStr) return "08:30";
  return timeStr.slice(0, 5);
}

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: "GOCOPET - Phòng khám Thú y & Petshop",
  phone: "0901 234 567",
  address: "TP. Hồ Chí Minh",
  bankCode: "MB",
  bankAccount: "0901234567",
  bankOwner: "GOCOPET CLINIC",
  telegramBotToken: "",
  telegramChatId: "",
  telegramEnabled: false,
  telegramEvents: {
    invoice: true,
    cashflow: true,
    appointment: true,
    low_stock: true,
  },
};

/**
 * Tải song song toàn bộ dữ liệu bằng Promise.all để tốc độ phản hồi nhanh nhất
 */
export const DEFAULT_ROLE_PERMISSIONS: RolePermission[] = [
  {
    role: "admin",
    label: "Quản trị hệ thống (Admin)",
    allowedTabs: [
      "dashboard",
      "pos",
      "appointments",
      "customers",
      "invoices",
      "spa_consult",
      "inventory",
      "purchasing",
      "suppliers",
      "cashbook",
      "boarding",
      "reminders",
      "reports",
      "admin_users",
    ],
    canEdit: true,
    canDelete: true,
  },
  {
    role: "owner",
    label: "Chủ shop",
    allowedTabs: [
      "dashboard",
      "pos",
      "appointments",
      "customers",
      "invoices",
      "spa_consult",
      "inventory",
      "purchasing",
      "suppliers",
      "cashbook",
      "boarding",
      "reminders",
      "reports",
    ],
    canEdit: true,
    canDelete: true,
  },
  {
    role: "vet",
    label: "Bác sĩ thú y",
    allowedTabs: [
      "dashboard",
      "pos",
      "appointments",
      "customers",
      "invoices",
      "boarding",
      "reminders",
    ],
    canEdit: true,
    canDelete: false,
  },
  {
    role: "groomer",
    label: "Nhân viên cắt tỉa (Spa)",
    allowedTabs: [
      "dashboard",
      "appointments",
      "customers",
      "spa_consult",
      "boarding",
    ],
    canEdit: false,
    canDelete: false,
  },
  {
    role: "cashier",
    label: "Thu ngân / Bán hàng",
    allowedTabs: [
      "dashboard",
      "pos",
      "appointments",
      "customers",
      "invoices",
      "inventory",
      "cashbook",
      "reminders",
    ],
    canEdit: true,
    canDelete: false,
  },
];

/**
 * Tải đủ toàn bộ dòng từ bảng có thể vượt quá giới hạn 1.000 dòng mặc định của Supabase PostgREST
 */
async function fetchAllPaginated<T>(
  queryBuilder: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: unknown }>
): Promise<{ data: T[] }> {
  const pageSize = 1000;
  let from = 0;
  const all: T[] = [];
  while (true) {
    const res = await queryBuilder(from, from + pageSize - 1);
    const chunk = res.data ?? [];
    all.push(...chunk);
    if (chunk.length < pageSize) break;
    from += pageSize;
  }
  return { data: all };
}

export async function fetchAllGocopetData(
  supabase: SupabaseClient,
  userId?: string,
  userEmail?: string | null
): Promise<GocopetSnapshot> {
  const [
    staffRes,
    customersRes,
    petsRes,
    servicesRes,
    appointmentsRes,
    medicalRes,
    roomsRes,
    staysRes,
    productsRes,
    remindersRes,
    invoicesRes,
    invoiceItemsRes,
    packagesRes,
    settingsRes,
    suppliersRes,
    batchesRes,
    invLogsRes,
    cashflowRes,
    spaStylesRes,
    rolePermsRes,
    purchaseOrdersRes,
    prescriptionsRes,
  ] = await Promise.all([
    supabase
      .from("staff")
      .select(
        "id, user_id, full_name, role, email, phone, avatar_color, base_salary, commission_rate"
      )
      .eq("is_active", true)
      .order("created_at"),
    supabase
      .from("customers")
      .select("id, full_name, phone, zalo_or_fb, address, debt_amount")
      .order("created_at", { ascending: false }),
    supabase
      .from("pets")
      .select(
        "id, customer_id, name, species, breed, weight_kg, allergies, photo_url"
      ),
    fetchAllPaginated((from, to) =>
      supabase
        .from("services")
        .select("id, name, category, price, duration_minutes")
        .eq("is_active", true)
        .order("name")
        .range(from, to)
    ),
    supabase
      .from("appointments")
      .select(
        "id, customer_id, pet_id, staff_id, service_id, service_name, category, is_pickup, appointment_date, start_time, status, pet_count, notes, map_link, pickup_address"
      )
      .order("start_time"),
    supabase
      .from("medical_records")
      .select(
        "id, pet_id, vet_id, visit_date, record_type, symptoms, diagnosis, vaccine_or_medicine, next_due_date, notes"
      )
      .order("visit_date", { ascending: false }),
    supabase
      .from("boarding_rooms")
      .select("id, room_code, room_type, daily_rate, status")
      .order("room_code"),
    supabase
      .from("boarding_stays")
      .select(
        "id, room_id, pet_id, customer_id, check_in_at, expected_check_out_at, feeding_notes, status"
      )
      .eq("status", "active"),
    fetchAllPaginated((from, to) =>
      supabase
        .from("products")
        .select(
          "id, sku, barcode, name, category, cost_price, sell_price, stock_qty, low_stock_threshold, unit"
        )
        .eq("is_active", true)
        .order("name")
        .range(from, to)
    ),
    supabase
      .from("reminders")
      .select(
        "id, customer_id, pet_id, reason, due_date, promo_code, discount_percent, status"
      )
      .order("due_date"),
    supabase
      .from("invoices")
      .select(
        "id, invoice_code, customer_id, doc_type, service_tag, notes, subtotal, discount_amount, total_amount, payment_method, status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("invoice_items")
      .select(
        "invoice_id, ref_id, item_type, item_name, qty, unit_price, line_total"
      ),
    supabase
      .from("customer_packages")
      .select(
        "id, customer_id, pet_id, package_name, total_sessions, used_sessions, price_paid, expires_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("shop_settings")
      .select(
        "shop_name, phone, address, bank_code, bank_account, bank_owner, telegram_bot_token, telegram_chat_id, telegram_enabled, telegram_events"
      )
      .eq("id", 1)
      .maybeSingle(),
    supabase
      .from("suppliers")
      .select("id, name, phone, address")
      .order("created_at", { ascending: false }),
    fetchAllPaginated((from, to) =>
      supabase
        .from("product_batches")
        .select(
          "id, product_id, purchase_order_id, batch_code, expiry_date, qty_remaining, cost_price"
        )
        .order("expiry_date", { ascending: true })
        .range(from, to)
    ),
    supabase
      .from("inventory_logs")
      .select("id, product_id, change_qty, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("cashflow_entries")
      .select(
        "id, entry_type, category, amount, description, entry_date, invoice_id, customer_id"
      )
      .order("entry_date", { ascending: false })
      .limit(500),
    supabase
      .from("spa_styles")
      .select(
        "id, breed, style_name, description, estimated_price, duration_minutes, image_url, is_3d"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("role_permissions")
      .select("role, label, allowed_tabs, can_edit, can_delete"),
    supabase
      .from("purchase_orders")
      .select("id, order_code, supplier_id, total_cost, notes, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("prescription_templates")
      .select("id, name, disease_group, notes, items")
      .eq("is_active", true)
      .order("name"),
  ]);

  const rawStaff = staffRes.data ?? [];
  const staff: StaffMember[] = rawStaff.map((s) => ({
    id: s.id,
    fullName: s.full_name,
    role: s.role,
    email: s.email ?? undefined,
    phone: s.phone ?? "",
    avatarColor: s.avatar_color ?? "#0284c7",
    baseSalary: Number(s.base_salary ?? 7000000),
    commissionRate: Number(s.commission_rate ?? 10),
  }));

  const services: ServiceItem[] = (servicesRes.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    price: Number(s.price ?? 0),
    durationMinutes: Number(s.duration_minutes ?? 30),
  }));

  const normalizedEmail = userEmail?.trim().toLowerCase();
  const matchedStaff =
    rawStaff.find((s) => userId && s.user_id === userId) ??
    rawStaff.find(
      (s) => normalizedEmail && s.email?.toLowerCase() === normalizedEmail
    );
  const currentUserRole: StaffRole =
    normalizedEmail === "tamfa0x@gmail.com"
      ? "admin"
      : ((matchedStaff?.role as StaffRole) ?? "admin");

  const staffMap = new Map(staff.map((s) => [s.id, s]));
  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const rawPets = petsRes.data ?? [];
  const rawCustomers = customersRes.data ?? [];
  const petMap = new Map(rawPets.map((p) => [p.id, p]));
  const customerMap = new Map(rawCustomers.map((c) => [c.id, c]));

  const spentByCustomer = new Map<string, { spent: number; visits: number }>();
  for (const inv of invoicesRes.data ?? []) {
    if (!inv.customer_id) continue;
    const prev = spentByCustomer.get(inv.customer_id) ?? { spent: 0, visits: 0 };
    spentByCustomer.set(inv.customer_id, {
      spent: prev.spent + Number(inv.total_amount ?? 0),
      visits: prev.visits + 1,
    });
  }

  const customers: Customer[] = rawCustomers.map((c) => {
    const stat = spentByCustomer.get(c.id);
    return {
      id: c.id,
      fullName: c.full_name,
      phone: c.phone,
      zaloOrFb: c.zalo_or_fb ?? "",
      address: c.address ?? undefined,
      debtAmount: Number(c.debt_amount ?? 0),
      totalVisits: stat?.visits ?? 0,
      totalSpent: stat?.spent ?? 0,
      pets: rawPets
        .filter((p) => p.customer_id === c.id)
        .map((p) => ({
          id: p.id,
          customerId: p.customer_id,
          name: p.name,
          species: p.species,
          breed: p.breed ?? "",
          weightKg: Number(p.weight_kg ?? 0),
          ageText: "",
          allergies: p.allergies ?? undefined,
          photoUrl: p.photo_url ?? undefined,
          lastVisit: "",
        })),
    };
  });

  const appointments: Appointment[] = (appointmentsRes.data ?? []).map((a) => {
    const cus = customerMap.get(a.customer_id);
    const pet = a.pet_id ? petMap.get(a.pet_id) : undefined;
    const svc = a.service_id ? serviceMap.get(a.service_id) : undefined;
    const rawCat = a.category || svc?.category;
    const resolvedServiceName =
      (a.service_name && a.service_name.trim()) ||
      svc?.name ||
      "Khám tổng quát";
    const isSurgery =
      rawCat === "surgery" ||
      (a.notes ?? "").toLowerCase().includes("mổ") ||
      resolvedServiceName.toLowerCase().includes("mổ");
    const cat: Appointment["category"] =
      rawCat === "spa" ||
      rawCat === "vaccine" ||
      rawCat === "clinic" ||
      rawCat === "surgery"
        ? rawCat
        : isSurgery
        ? "surgery"
        : "clinic";
    const status: Appointment["status"] =
      a.status === "completed" ||
      a.status === "checked_in" ||
      a.status === "picked_up"
        ? a.status
        : "scheduled";

    return {
      id: a.id,
      customerId: a.customer_id ?? undefined,
      petId: a.pet_id ?? undefined,
      appointmentDate: toIsoDate(a.appointment_date),
      timeSlot: normalizeTimeSlot(a.start_time),
      staffId: a.staff_id ?? staff[0]?.id ?? "",
      customerName: cus?.full_name ?? "Khách vãng lai",
      phone: cus?.phone ?? "",
      petName: pet?.name ?? "Thú cưng",
      petSpecies: pet?.species ?? "dog",
      petCount: Number(a.pet_count ?? 1),
      serviceName: resolvedServiceName,
      category: cat,
      status,
      isPickup: Boolean(a.is_pickup || a.pickup_address || a.map_link),
      notes: a.notes ?? undefined,
      mapLink: a.map_link ?? undefined,
      pickupAddress: a.pickup_address ?? undefined,
    };
  });

  const medicalRecords: MedicalRecord[] = (medicalRes.data ?? []).map((m) => {
    const pet = petMap.get(m.pet_id);
    const cus = pet ? customerMap.get(pet.customer_id) : undefined;
    const vet = m.vet_id ? staffMap.get(m.vet_id) : undefined;
    return {
      id: m.id,
      petId: m.pet_id,
      petName: pet?.name ?? "Thú cưng",
      ownerName: cus?.full_name ?? "",
      visitDate: formatDateVi(m.visit_date),
      visitDateIso: toIsoDate(m.visit_date),
      type: m.record_type === "surgery" ? "exam" : m.record_type,
      vetName: vet?.fullName ?? "Bác sĩ Gocopet",
      symptoms: m.symptoms ?? undefined,
      diagnosis: m.diagnosis ?? "",
      medicineOrVaccine: m.vaccine_or_medicine ?? "",
      nextDueDate: m.next_due_date ? formatDateVi(m.next_due_date) : undefined,
      notes: m.notes ?? undefined,
    };
  });

  const activeStaysByRoom = new Map(
    (staysRes.data ?? []).map((s) => [s.room_id, s])
  );

  const rooms: BoardingRoom[] = (roomsRes.data ?? []).map((r) => {
    const stay = activeStaysByRoom.get(r.id);
    const pet = stay ? petMap.get(stay.pet_id) : undefined;
    const cus = stay ? customerMap.get(stay.customer_id) : undefined;
    return {
      id: r.id,
      roomCode: r.room_code,
      roomType: r.room_type,
      dailyRate: Number(r.daily_rate ?? 0),
      status: r.status === "maintenance" ? "cleaning" : r.status,
      petId: stay?.pet_id,
      petName: pet?.name,
      ownerName: cus?.full_name,
      checkIn: stay ? formatDateVi(stay.check_in_at) : undefined,
      checkOut: stay ? formatDateVi(stay.expected_check_out_at) : undefined,
      feedingNotes: stay?.feeding_notes ?? undefined,
    };
  });

  const products: Product[] = (productsRes.data ?? []).map((p) => ({
    id: p.id,
    sku: p.sku ?? "",
    barcode: p.barcode ?? undefined,
    name: p.name,
    category: p.category === "other" ? "accessory" : p.category,
    costPrice: Number(p.cost_price ?? 0),
    sellPrice: Number(p.sell_price ?? 0),
    stockQty: Number(p.stock_qty ?? 0),
    lowStockThreshold: Number(p.low_stock_threshold ?? 5),
    unit: p.unit ?? "cái",
  }));

  const productMap = new Map(products.map((p) => [p.id, p]));

  const suppliers: Supplier[] = (suppliersRes.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    phone: s.phone ?? "",
    address: s.address ?? "",
  }));

  const supplierMap = new Map(suppliers.map((s) => [s.id, s]));

  const batches: ProductBatch[] = (batchesRes.data ?? []).map((b) => ({
    id: b.id,
    productId: b.product_id,
    purchaseOrderId: b.purchase_order_id ?? undefined,
    productName: productMap.get(b.product_id)?.name ?? "Sản phẩm",
    batchCode: b.batch_code ?? "LO-01",
    expiryDate: b.expiry_date ? formatDateVi(b.expiry_date) : undefined,
    expiryDateIso: b.expiry_date ? toIsoDate(b.expiry_date) : undefined,
    qtyRemaining: Number(b.qty_remaining ?? 0),
    costPrice: Number(b.cost_price ?? 0),
  }));

  const purchaseOrders: PurchaseOrderRecord[] = (
    purchaseOrdersRes.data ?? []
  ).map((po) => {
    const poBatches = batches.filter((b) => b.purchaseOrderId === po.id);
    return {
      id: po.id,
      orderCode: po.order_code,
      supplierName:
        (po.supplier_id ? supplierMap.get(po.supplier_id)?.name : undefined) ??
        "Nhà cung cấp lẻ",
      totalCost: Number(po.total_cost ?? 0),
      notes: po.notes ?? undefined,
      createdAt: formatDateVi(po.created_at),
      createdDateIso: toIsoDate(po.created_at),
      items: poBatches.map((b) => ({
        productName: b.productName,
        batchCode: b.batchCode,
        expiryDate: b.expiryDate,
        qty: b.qtyRemaining,
        costPrice: b.costPrice,
        lineTotal: b.qtyRemaining * b.costPrice,
      })),
    };
  });

  const inventoryLogs: InventoryLogItem[] = (invLogsRes.data ?? []).map((l) => ({
    id: l.id,
    productId: l.product_id,
    productName: productMap.get(l.product_id)?.name ?? "Sản phẩm",
    changeQty: Number(l.change_qty ?? 0),
    reason: l.reason,
    createdAt: formatDateVi(l.created_at),
    createdDateIso: toIsoDate(l.created_at),
  }));

  const invoiceCodeMap = new Map(
    (invoicesRes.data ?? []).map((inv) => [inv.id, inv.invoice_code])
  );
  const cashflowEntries: CashflowEntry[] = (cashflowRes.data ?? []).map((cf) => {
    const cus = cf.customer_id ? customerMap.get(cf.customer_id) : undefined;
    return {
      id: cf.id,
      entryType: cf.entry_type,
      category: cf.category,
      amount: Number(cf.amount ?? 0),
      description: cf.description ?? "",
      entryDate: formatDateVi(cf.entry_date),
      entryDateIso: toIsoDate(cf.entry_date),
      invoiceId: cf.invoice_id ?? undefined,
      invoiceCode: cf.invoice_id
        ? invoiceCodeMap.get(cf.invoice_id) ?? undefined
        : undefined,
      customerId: cf.customer_id ?? undefined,
      customerName: cus?.full_name ?? undefined,
    };
  });

  const reminders: ReminderItem[] = (remindersRes.data ?? []).map((r) => {
    const cus = customerMap.get(r.customer_id);
    const pet = r.pet_id ? petMap.get(r.pet_id) : undefined;
    return {
      id: r.id,
      customerName: cus?.full_name ?? "Khách hàng",
      phone: cus?.phone ?? "",
      petName: pet?.name ?? "Thú cưng",
      reason: r.reason,
      daysSinceLast: 30,
      dueDate: formatDateVi(r.due_date),
      dueDateIso: toIsoDate(r.due_date),
      promoCode: r.promo_code ?? "GOCOPET10",
      discountPercent: Number(r.discount_percent ?? 10),
      status: r.status === "dismissed" ? "sent" : r.status,
    };
  });

  const rawItems = invoiceItemsRes.data ?? [];
  const invoices: InvoiceRecord[] = (invoicesRes.data ?? []).map((inv) => {
    const cus = inv.customer_id ? customerMap.get(inv.customer_id) : undefined;
    return {
      id: inv.id,
      invoiceCode: inv.invoice_code,
      customerId: inv.customer_id ?? undefined,
      customerName: cus?.full_name ?? "Khách lẻ",
      docType: inv.doc_type === "order" ? "order" : "invoice",
      serviceTag:
        inv.service_tag === "medical" ||
        inv.service_tag === "surgery" ||
        inv.service_tag === "delivery"
          ? inv.service_tag
          : "retail",
      notes: inv.notes ?? undefined,
      subtotal: Number(inv.subtotal ?? 0),
      discountAmount: Number(inv.discount_amount ?? 0),
      totalAmount: Number(inv.total_amount ?? 0),
      paymentMethod: inv.payment_method,
      status: inv.status,
      createdAt: formatDateVi(inv.created_at),
      createdDateIso: toIsoDate(inv.created_at),
      items: rawItems
        .filter((it) => it.invoice_id === inv.id)
        .map((it) => ({
          refId: it.ref_id ?? undefined,
          itemType: it.item_type,
          itemName: it.item_name,
          qty: Number(it.qty ?? 1),
          unitPrice: Number(it.unit_price ?? 0),
          lineTotal: Number(it.line_total ?? 0),
        })),
    };
  });

  const packages: CustomerPackage[] = (packagesRes.data ?? []).map((pk) => {
    const cus = customerMap.get(pk.customer_id);
    const pet = pk.pet_id ? petMap.get(pk.pet_id) : undefined;
    return {
      id: pk.id,
      customerId: pk.customer_id,
      customerName: cus?.full_name ?? "Khách hàng",
      petName: pet?.name,
      packageName: pk.package_name,
      totalSessions: Number(pk.total_sessions ?? 10),
      usedSessions: Number(pk.used_sessions ?? 0),
      pricePaid: Number(pk.price_paid ?? 0),
      expiresAt: pk.expires_at ? formatDateVi(pk.expires_at) : undefined,
    };
  });

  const shopSettings: ShopSettings = settingsRes.data
    ? {
        shopName: settingsRes.data.shop_name || DEFAULT_SHOP_SETTINGS.shopName,
        phone: settingsRes.data.phone || DEFAULT_SHOP_SETTINGS.phone,
        address: settingsRes.data.address || DEFAULT_SHOP_SETTINGS.address,
        bankCode: settingsRes.data.bank_code || DEFAULT_SHOP_SETTINGS.bankCode,
        bankAccount:
          settingsRes.data.bank_account || DEFAULT_SHOP_SETTINGS.bankAccount,
        bankOwner:
          settingsRes.data.bank_owner || DEFAULT_SHOP_SETTINGS.bankOwner,
        telegramBotToken: settingsRes.data.telegram_bot_token ?? "",
        telegramChatId: settingsRes.data.telegram_chat_id ?? "",
        telegramEnabled: Boolean(settingsRes.data.telegram_enabled),
        telegramEvents: {
          invoice: settingsRes.data.telegram_events?.invoice !== false,
          cashflow: settingsRes.data.telegram_events?.cashflow !== false,
          appointment: settingsRes.data.telegram_events?.appointment !== false,
          low_stock: settingsRes.data.telegram_events?.low_stock !== false,
        },
      }
    : DEFAULT_SHOP_SETTINGS;

  const prescriptionTemplates: PrescriptionTemplate[] = (
    prescriptionsRes.data ?? []
  ).map((pt) => ({
    id: pt.id,
    name: pt.name,
    diseaseGroup: pt.disease_group || "Nội khoa",
    notes: pt.notes ?? undefined,
    items: Array.isArray(pt.items) ? (pt.items as PrescriptionTemplateItem[]) : [],
  }));

  const spaStyles: SpaStyleItem[] = (spaStylesRes.data ?? []).map((s) => ({
    id: s.id,
    breed: s.breed,
    styleName: s.style_name,
    description: s.description ?? "",
    estimatedPrice: Number(s.estimated_price ?? 300000),
    durationMinutes: Number(s.duration_minutes ?? 60),
    imageUrl: s.image_url,
    is3d: Boolean(s.is_3d),
  }));

  const rolePermissions: RolePermission[] =
    (rolePermsRes.data ?? []).length > 0
      ? (rolePermsRes.data ?? []).map((rp) => ({
          role: rp.role as StaffRole,
          label: rp.label,
          allowedTabs: rp.allowed_tabs ?? [],
          canEdit: rp.can_edit !== false,
          canDelete: Boolean(rp.can_delete),
        }))
      : DEFAULT_ROLE_PERMISSIONS;

  return {
    staff,
    services,
    appointments,
    customers,
    medicalRecords,
    rooms,
    products,
    suppliers,
    batches,
    purchaseOrders,
    inventoryLogs,
    cashflowEntries,
    reminders,
    invoices,
    packages,
    spaStyles,
    prescriptionTemplates,
    rolePermissions,
    shopSettings,
    currentUserRole,
  };
}

export async function createCustomerInDb(
  supabase: SupabaseClient,
  payload: { fullName: string; phone: string; zaloOrFb: string; address?: string }
) {
  const { data, error } = await supabase
    .from("customers")
    .insert({
      full_name: payload.fullName.trim(),
      phone: payload.phone.replace(/\s+/g, ""),
      zalo_or_fb: payload.zaloOrFb.trim() || null,
      address: payload.address?.trim() || null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function uploadPetPhotoToStorage(
  supabase: SupabaseClient,
  file: File
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `pets/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from("pet-media")
    .upload(path, file, { upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from("pet-media").getPublicUrl(path);
  return data.publicUrl;
}

export async function createPetInDb(
  supabase: SupabaseClient,
  payload: {
    customerId: string;
    name: string;
    species: "dog" | "cat" | "other";
    breed: string;
    weightKg: number;
    allergies?: string;
    photoUrl?: string;
  }
) {
  const { data, error } = await supabase
    .from("pets")
    .insert({
      customer_id: payload.customerId,
      name: payload.name.trim(),
      species: payload.species,
      breed: payload.breed.trim() || null,
      weight_kg: payload.weightKg || null,
      allergies: payload.allergies?.trim() || null,
      photo_url: payload.photoUrl ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function createMedicalRecordInDb(
  supabase: SupabaseClient,
  payload: {
    customerId: string;
    petId: string;
    vetId?: string;
    visitDate?: string;
    recordType: "exam" | "vaccine" | "deworm" | "spa_note";
    symptoms?: string;
    diagnosis: string;
    medicineOrVaccine: string;
    nextDueDate?: string;
    notes?: string;
  }
) {
  const { error } = await supabase.from("medical_records").insert({
    pet_id: payload.petId,
    vet_id: payload.vetId || null,
    visit_date: payload.visitDate || new Date().toISOString().slice(0, 10),
    record_type: payload.recordType,
    symptoms: payload.symptoms?.trim() || null,
    diagnosis: payload.diagnosis.trim(),
    vaccine_or_medicine: payload.medicineOrVaccine.trim(),
    next_due_date: payload.nextDueDate || null,
    notes: payload.notes?.trim() || null,
  });
  if (error) throw error;

  if (payload.nextDueDate) {
    const reasonMap: Record<typeof payload.recordType, string> = {
      vaccine: `Nhắc lịch tái chủng: ${payload.medicineOrVaccine || "Vaccine"}`,
      deworm: `Đến kỳ tẩy giun / nhỏ ve rận nhắc lại`,
      spa_note: `Đến kỳ cắt tỉa lông & tắm Spa định kỳ`,
      exam: `Lịch tái khám theo hẹn bác sĩ (${payload.diagnosis})`,
    };
    await supabase.from("reminders").insert({
      customer_id: payload.customerId,
      pet_id: payload.petId,
      reason: reasonMap[payload.recordType],
      due_date: payload.nextDueDate,
      promo_code: payload.recordType === "vaccine" ? "VACCINE10" : "GOCOPET15",
      discount_percent: payload.recordType === "vaccine" ? 10 : 15,
      status: "due",
    });
  }
}

export async function createAppointmentInDb(
  supabase: SupabaseClient,
  item: Appointment
) {
  const cleanPhone =
    item.phone.replace(/\s+/g, "") || `09${Date.now().toString().slice(-8)}`;

  const { data: existingCus } = await supabase
    .from("customers")
    .select("id")
    .eq("phone", cleanPhone)
    .maybeSingle();

  let customerId = existingCus?.id;
  if (!customerId) {
    const { data: newCus, error } = await supabase
      .from("customers")
      .insert({ full_name: item.customerName, phone: cleanPhone })
      .select("id")
      .single();
    if (error) throw error;
    customerId = newCus.id;
  }

  const petNameClean = item.petName.trim() || "Chưa rõ tên";
  const { data: existingPet } = await supabase
    .from("pets")
    .select("id")
    .eq("customer_id", customerId)
    .eq("name", petNameClean)
    .maybeSingle();

  let petId = existingPet?.id;
  if (!petId) {
    const { data: newPet, error } = await supabase
      .from("pets")
      .insert({
        customer_id: customerId,
        name: petNameClean,
        species: item.petSpecies,
      })
      .select("id")
      .single();
    if (error) throw error;
    petId = newPet.id;
  }

  const { data: svc } = await supabase
    .from("services")
    .select("id")
    .ilike("name", item.serviceName.trim())
    .limit(1)
    .maybeSingle();

  const { error: apptError } = await supabase.from("appointments").insert({
    customer_id: customerId,
    pet_id: petId,
    staff_id: item.staffId || null,
    service_id: svc?.id ?? null,
    service_name: item.serviceName.trim() || "Dịch vụ Gocopet",
    category: item.category,
    is_pickup: Boolean(item.isPickup),
    appointment_date:
      item.appointmentDate || new Date().toISOString().slice(0, 10),
    start_time: item.timeSlot,
    status: item.status || "scheduled",
    pet_count: item.petCount || 1,
    notes: item.notes?.trim() || null,
    map_link: item.isPickup ? item.mapLink?.trim() || null : null,
    pickup_address: item.isPickup ? item.pickupAddress?.trim() || null : null,
  });
  if (apptError) throw apptError;
}

export async function updateAppointmentInDb(
  supabase: SupabaseClient,
  item: Appointment
) {
  const { data: svc } = await supabase
    .from("services")
    .select("id")
    .ilike("name", item.serviceName.trim())
    .limit(1)
    .maybeSingle();

  const { error } = await supabase
    .from("appointments")
    .update({
      appointment_date: item.appointmentDate,
      start_time: item.timeSlot,
      service_id: svc?.id ?? null,
      service_name: item.serviceName.trim() || "Dịch vụ Gocopet",
      category: item.category,
      is_pickup: Boolean(item.isPickup),
      status: item.status,
      pet_count: item.petCount || 1,
      notes: item.notes?.trim() || null,
      map_link: item.isPickup ? item.mapLink?.trim() || null : null,
      pickup_address: item.isPickup ? item.pickupAddress?.trim() || null : null,
    })
    .eq("id", item.id);
  if (error) throw error;
}

export async function updateAppointmentStatusInDb(
  supabase: SupabaseClient,
  appointmentId: string,
  status: Appointment["status"]
) {
  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", appointmentId);
  if (error) throw error;
}

export async function deleteAppointmentInDb(
  supabase: SupabaseClient,
  appointmentId: string
) {
  const { error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", appointmentId);
  if (error) throw error;
}

export async function updateCustomerInDb(
  supabase: SupabaseClient,
  id: string,
  payload: { fullName: string; phone: string; zaloOrFb: string; address?: string }
) {
  const { error } = await supabase
    .from("customers")
    .update({
      full_name: payload.fullName.trim(),
      phone: payload.phone.replace(/\s+/g, ""),
      zalo_or_fb: payload.zaloOrFb.trim() || null,
      address: payload.address?.trim() || null,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteCustomerInDb(
  supabase: SupabaseClient,
  id: string
) {
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) throw error;
}

export async function updatePetInDb(
  supabase: SupabaseClient,
  id: string,
  payload: {
    name: string;
    species: "dog" | "cat" | "other";
    breed: string;
    weightKg: number;
    allergies?: string;
    photoUrl?: string;
  }
) {
  const updateData: Record<string, unknown> = {
    name: payload.name.trim(),
    species: payload.species,
    breed: payload.breed.trim() || null,
    weight_kg: payload.weightKg || null,
    allergies: payload.allergies?.trim() || null,
  };
  if (payload.photoUrl) updateData.photo_url = payload.photoUrl;
  const { error } = await supabase.from("pets").update(updateData).eq("id", id);
  if (error) throw error;
}

export async function deletePetInDb(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("pets").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteMedicalRecordInDb(
  supabase: SupabaseClient,
  id: string
) {
  const { error } = await supabase
    .from("medical_records")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function updateSupplierInDb(
  supabase: SupabaseClient,
  id: string,
  payload: { name: string; phone: string; address: string }
) {
  const { error } = await supabase
    .from("suppliers")
    .update({
      name: payload.name.trim(),
      phone: payload.phone.trim() || null,
      address: payload.address.trim() || null,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function updateCashflowEntryInDb(
  supabase: SupabaseClient,
  id: string,
  payload: {
    entryType: "income" | "expense";
    category: string;
    amount: number;
    description: string;
    entryDate: string;
  }
) {
  const { error } = await supabase
    .from("cashflow_entries")
    .update({
      entry_type: payload.entryType,
      category: payload.category,
      amount: payload.amount,
      description: payload.description.trim() || null,
      entry_date: payload.entryDate,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function checkInBoardingRoomInDb(
  supabase: SupabaseClient,
  payload: {
    roomId: string;
    customerId: string;
    petId: string;
    expectedCheckOutDate: string;
    feedingNotes: string;
  }
) {
  const { error: stayErr } = await supabase.from("boarding_stays").insert({
    room_id: payload.roomId,
    customer_id: payload.customerId,
    pet_id: payload.petId,
    check_in_at: new Date().toISOString(),
    expected_check_out_at: new Date(
      `${payload.expectedCheckOutDate}T18:00:00`
    ).toISOString(),
    feeding_notes: payload.feedingNotes.trim() || null,
    status: "active",
  });
  if (stayErr) throw stayErr;

  const { error: roomErr } = await supabase
    .from("boarding_rooms")
    .update({ status: "occupied" })
    .eq("id", payload.roomId);
  if (roomErr) throw roomErr;
}

export async function updateBoardingRoomStatusInDb(
  supabase: SupabaseClient,
  roomId: string,
  nextStatus: "available" | "occupied" | "cleaning"
) {
  if (nextStatus === "cleaning") {
    await supabase
      .from("boarding_stays")
      .update({
        status: "completed",
        actual_check_out_at: new Date().toISOString(),
      })
      .eq("room_id", roomId)
      .eq("status", "active");
  }
  const { error } = await supabase
    .from("boarding_rooms")
    .update({ status: nextStatus })
    .eq("id", roomId);
  if (error) throw error;
}

export interface UnifiedPosLine {
  id: string;
  itemType: "service" | "product" | "boarding";
  refId: string;
  itemName: string;
  unitPrice: number;
  qty: number;
  currentStock?: number;
}

function toNullableUuid(val?: string | null): string | null {
  if (!val) return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    val
  )
    ? val
    : null;
}

export async function checkoutUnifiedPosInDb(
  supabase: SupabaseClient,
  payload: {
    lines: UnifiedPosLine[];
    customerId?: string;
    docType: "invoice" | "order";
    serviceTag: "retail" | "medical" | "surgery" | "delivery";
    notes?: string;
    discountPercent?: number;
    discountAmount?: number;
    paymentMethod: "cash" | "transfer" | "card";
    isDebt: boolean;
  }
): Promise<InvoiceRecord> {
  const subtotal = payload.lines.reduce(
    (s, i) => s + i.unitPrice * i.qty,
    0
  );
  const discountAmount =
    typeof payload.discountAmount === "number"
      ? Math.min(subtotal, Math.max(0, Math.round(payload.discountAmount)))
      : Math.round((subtotal * (payload.discountPercent ?? 0)) / 100);
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const prefix = payload.docType === "order" ? "DH" : "HD";
  const invoiceCode = `${prefix}-${Date.now().toString().slice(-6)}`;

  const { data: invoice, error: invError } = await supabase
    .from("invoices")
    .insert({
      invoice_code: invoiceCode,
      customer_id: payload.customerId || null,
      doc_type: payload.docType,
      service_tag: payload.serviceTag,
      notes: payload.notes?.trim() || null,
      subtotal,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      payment_method: payload.paymentMethod,
      status: payload.isDebt || payload.docType === "order" ? "unpaid" : "paid",
    })
    .select("id, created_at")
    .single();
  if (invError) throw invError;

  await supabase.from("invoice_items").insert(
    payload.lines.map((line) => ({
      invoice_id: invoice.id,
      item_type: line.itemType,
      ref_id: toNullableUuid(line.refId),
      item_name: line.itemName,
      qty: line.qty,
      unit_price: line.unitPrice,
      line_total: line.unitPrice * line.qty,
    }))
  );

  // Trừ tồn kho các dòng là sản phẩm khi xuất hóa đơn ngay
  if (payload.docType === "invoice") {
    const productLines = payload.lines.filter((l) => l.itemType === "product");
    await Promise.all(
      productLines.map((line) =>
        Promise.all([
          supabase
            .from("products")
            .update({
              stock_qty: Math.max(0, (line.currentStock ?? 0) - line.qty),
            })
            .eq("id", line.refId),
          supabase.from("inventory_logs").insert({
            product_id: line.refId,
            change_qty: -line.qty,
            reason: `Bán hàng POS (${invoiceCode})`,
          }),
        ])
      )
    );
  }

  // Cộng công nợ nếu khách ghi nợ
  let customerFullName = "Khách lẻ";
  if (payload.customerId) {
    const { data: cus } = await supabase
      .from("customers")
      .select("full_name, debt_amount")
      .eq("id", payload.customerId)
      .maybeSingle();
    if (cus?.full_name) customerFullName = cus.full_name;
    if (payload.isDebt) {
      const currentDebt = Number(cus?.debt_amount ?? 0);
      await supabase
        .from("customers")
        .update({ debt_amount: currentDebt + totalAmount })
        .eq("id", payload.customerId);
    }
  }

  // Tự động tạo Phiếu Thu mua hàng trên Sổ Quỹ nếu hóa đơn đã thanh toán
  const finalStatus =
    payload.isDebt || payload.docType === "order" ? "unpaid" : "paid";
  if (finalStatus === "paid" && totalAmount > 0) {
    await supabase.from("cashflow_entries").insert({
      entry_type: "income",
      category: "sales",
      amount: totalAmount,
      description: `Thu tiền hóa đơn ${invoiceCode} — ${customerFullName}`,
      entry_date: toIsoDate(invoice.created_at),
      invoice_id: invoice.id,
      customer_id: payload.customerId || null,
    });
  }

  return {
    id: invoice.id,
    invoiceCode,
    customerId: payload.customerId,
    customerName: customerFullName,
    docType: payload.docType,
    serviceTag: payload.serviceTag,
    notes: payload.notes,
    subtotal,
    discountAmount,
    totalAmount,
    paymentMethod: payload.paymentMethod,
    status: finalStatus,
    createdAt: formatDateVi(invoice.created_at),
    createdDateIso: toIsoDate(invoice.created_at),
    items: payload.lines.map((l) => ({
      refId: l.refId,
      itemType: l.itemType,
      itemName: l.itemName,
      qty: l.qty,
      unitPrice: l.unitPrice,
      lineTotal: l.unitPrice * l.qty,
    })),
  };
}

export async function convertOrderToInvoiceInDb(
  supabase: SupabaseClient,
  invoiceId: string
) {
  const { data: inv, error: fetchErr } = await supabase
    .from("invoices")
    .select("id, invoice_code, customer_id, doc_type, total_amount, status")
    .eq("id", invoiceId)
    .maybeSingle();
  if (fetchErr) throw fetchErr;

  const { error } = await supabase
    .from("invoices")
    .update({ doc_type: "invoice", status: "paid" })
    .eq("id", invoiceId);
  if (error) throw error;

  if (!inv) return;

  // Trừ tồn kho các sản phẩm trong đơn đặt hàng khi chuyển sang hóa đơn
  if (inv.doc_type === "order") {
    const { data: items } = await supabase
      .from("invoice_items")
      .select("ref_id, item_type, qty")
      .eq("invoice_id", invoiceId);
    const prodItems = (items ?? []).filter(
      (it) => it.item_type === "product" && it.ref_id
    );
    await Promise.all(
      prodItems.map(async (it) => {
        const { data: prod } = await supabase
          .from("products")
          .select("stock_qty")
          .eq("id", it.ref_id)
          .maybeSingle();
        if (prod) {
          await supabase
            .from("products")
            .update({
              stock_qty: Math.max(
                0,
                Number(prod.stock_qty ?? 0) - Number(it.qty ?? 1)
              ),
            })
            .eq("id", it.ref_id);
          await supabase.from("inventory_logs").insert({
            product_id: it.ref_id,
            change_qty: -Number(it.qty ?? 1),
            reason: `Chuyển đơn đặt thành HĐ (${inv.invoice_code})`,
          });
        }
      })
    );
  }

  // Tự động tạo Phiếu Thu trên Sổ Quỹ nếu chưa có
  const totalAmount = Number(inv.total_amount ?? 0);
  if (totalAmount > 0) {
    const { data: existingCf } = await supabase
      .from("cashflow_entries")
      .select("id")
      .eq("invoice_id", invoiceId)
      .maybeSingle();
    if (!existingCf) {
      let cusName = "Khách lẻ";
      if (inv.customer_id) {
        const { data: cus } = await supabase
          .from("customers")
          .select("full_name")
          .eq("id", inv.customer_id)
          .maybeSingle();
        if (cus?.full_name) cusName = cus.full_name;
      }
      await supabase.from("cashflow_entries").insert({
        entry_type: "income",
        category: "sales",
        amount: totalAmount,
        description: `Thu tiền hóa đơn ${inv.invoice_code} — ${cusName}`,
        entry_date: new Date().toISOString().slice(0, 10),
        invoice_id: invoiceId,
        customer_id: inv.customer_id || null,
      });
    }
  }
}

export async function updateInvoiceInDb(
  supabase: SupabaseClient,
  invoiceId: string,
  payload: {
    customerId?: string;
    docType: "invoice" | "order";
    serviceTag: "retail" | "medical" | "surgery" | "delivery";
    paymentMethod: "cash" | "transfer" | "card";
    status: "paid" | "unpaid" | "refunded";
    notes?: string;
    discountAmount: number;
    items: {
      refId?: string;
      itemType: "service" | "product" | "boarding";
      itemName: string;
      qty: number;
      unitPrice: number;
    }[];
  }
) {
  const { data: prevInv } = await supabase
    .from("invoices")
    .select("invoice_code, customer_id, doc_type, total_amount, status, created_at")
    .eq("id", invoiceId)
    .maybeSingle();

  const subtotal = payload.items.reduce(
    (s, it) => s + it.unitPrice * it.qty,
    0
  );
  const discountAmount = Math.min(
    subtotal,
    Math.max(0, Math.round(payload.discountAmount))
  );
  const totalAmount = Math.max(0, subtotal - discountAmount);

  const { error } = await supabase
    .from("invoices")
    .update({
      customer_id: payload.customerId || null,
      doc_type: payload.docType,
      service_tag: payload.serviceTag,
      payment_method: payload.paymentMethod,
      status: payload.status,
      notes: payload.notes?.trim() || null,
      subtotal,
      discount_amount: discountAmount,
      total_amount: totalAmount,
    })
    .eq("id", invoiceId);
  if (error) throw error;

  // Cập nhật lại danh sách chi tiết hóa đơn
  await supabase.from("invoice_items").delete().eq("invoice_id", invoiceId);
  if (payload.items.length > 0) {
    await supabase.from("invoice_items").insert(
      payload.items.map((it) => ({
        invoice_id: invoiceId,
        ref_id: toNullableUuid(it.refId),
        item_type: it.itemType,
        item_name: it.itemName,
        qty: it.qty,
        unit_price: it.unitPrice,
        line_total: it.unitPrice * it.qty,
      }))
    );
  }

  // Điều chỉnh công nợ khách nếu trạng thái nợ thay đổi
  if (prevInv) {
    const prevWasDebt =
      prevInv.doc_type === "invoice" &&
      prevInv.status === "unpaid" &&
      Boolean(prevInv.customer_id);
    const nextIsDebt =
      payload.docType === "invoice" &&
      payload.status === "unpaid" &&
      Boolean(payload.customerId);

    if (prevWasDebt && prevInv.customer_id) {
      const { data: c } = await supabase
        .from("customers")
        .select("debt_amount")
        .eq("id", prevInv.customer_id)
        .maybeSingle();
      const curDebt = Number(c?.debt_amount ?? 0);
      await supabase
        .from("customers")
        .update({
          debt_amount: Math.max(0, curDebt - Number(prevInv.total_amount ?? 0)),
        })
        .eq("id", prevInv.customer_id);
    }
    if (nextIsDebt && payload.customerId) {
      const { data: c } = await supabase
        .from("customers")
        .select("debt_amount")
        .eq("id", payload.customerId)
        .maybeSingle();
      const curDebt = Number(c?.debt_amount ?? 0);
      await supabase
        .from("customers")
        .update({ debt_amount: curDebt + totalAmount })
        .eq("id", payload.customerId);
    }
  }

  // Đồng bộ Phiếu Thu liên kết trên Sổ Quỹ
  const { data: existingCf } = await supabase
    .from("cashflow_entries")
    .select("id")
    .eq("invoice_id", invoiceId)
    .maybeSingle();

  if (payload.status === "paid" && totalAmount > 0) {
    let cusName = "Khách lẻ";
    if (payload.customerId) {
      const { data: cus } = await supabase
        .from("customers")
        .select("full_name")
        .eq("id", payload.customerId)
        .maybeSingle();
      if (cus?.full_name) cusName = cus.full_name;
    }
    const desc = `Thu tiền hóa đơn ${prevInv?.invoice_code ?? ""} — ${cusName}`;
    if (existingCf) {
      await supabase
        .from("cashflow_entries")
        .update({
          amount: totalAmount,
          description: desc,
          customer_id: payload.customerId || null,
        })
        .eq("id", existingCf.id);
    } else {
      await supabase.from("cashflow_entries").insert({
        entry_type: "income",
        category: "sales",
        amount: totalAmount,
        description: desc,
        entry_date: toIsoDate(prevInv?.created_at),
        invoice_id: invoiceId,
        customer_id: payload.customerId || null,
      });
    }
  } else if (existingCf) {
    await supabase.from("cashflow_entries").delete().eq("id", existingCf.id);
  }
}

export async function deleteInvoiceInDb(
  supabase: SupabaseClient,
  invoiceId: string
) {
  const { data: inv } = await supabase
    .from("invoices")
    .select("id, invoice_code, customer_id, doc_type, total_amount, status")
    .eq("id", invoiceId)
    .maybeSingle();

  if (inv) {
    // Hoàn lại tồn kho nếu là hóa đơn đã trừ kho
    if (inv.doc_type === "invoice") {
      const { data: items } = await supabase
        .from("invoice_items")
        .select("ref_id, item_type, qty")
        .eq("invoice_id", invoiceId);
      const prodItems = (items ?? []).filter(
        (it) => it.item_type === "product" && it.ref_id
      );
      await Promise.all(
        prodItems.map(async (it) => {
          const { data: prod } = await supabase
            .from("products")
            .select("stock_qty")
            .eq("id", it.ref_id)
            .maybeSingle();
          if (prod) {
            await supabase
              .from("products")
              .update({
                stock_qty: Number(prod.stock_qty ?? 0) + Number(it.qty ?? 1),
              })
              .eq("id", it.ref_id);
            await supabase.from("inventory_logs").insert({
              product_id: it.ref_id,
              change_qty: Number(it.qty ?? 1),
              reason: `Hoàn tồn kho do xóa hóa đơn (${inv.invoice_code})`,
            });
          }
        })
      );
    }

    // Trừ lại công nợ nếu là hóa đơn ghi nợ
    if (inv.doc_type === "invoice" && inv.status === "unpaid" && inv.customer_id) {
      const { data: cus } = await supabase
        .from("customers")
        .select("debt_amount")
        .eq("id", inv.customer_id)
        .maybeSingle();
      if (cus) {
        await supabase
          .from("customers")
          .update({
            debt_amount: Math.max(
              0,
              Number(cus.debt_amount ?? 0) - Number(inv.total_amount ?? 0)
            ),
          })
          .eq("id", inv.customer_id);
      }
    }
  }

  await supabase.from("cashflow_entries").delete().eq("invoice_id", invoiceId);
  await supabase.from("invoice_items").delete().eq("invoice_id", invoiceId);
  const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
  if (error) throw error;
}

export async function saveServiceInDb(
  supabase: SupabaseClient,
  payload: {
    id?: string;
    name: string;
    category: "clinic" | "vaccine" | "injection" | "spa" | "boarding";
    price: number;
    durationMinutes: number;
  }
) {
  if (payload.id) {
    const { error } = await supabase
      .from("services")
      .update({
        name: payload.name.trim(),
        category: payload.category,
        price: payload.price,
        duration_minutes: payload.durationMinutes,
      })
      .eq("id", payload.id);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from("services").insert({
    name: payload.name.trim(),
    category: payload.category,
    price: payload.price,
    duration_minutes: payload.durationMinutes,
  });
  if (error) throw error;
}

export async function deleteServiceInDb(
  supabase: SupabaseClient,
  serviceId: string
) {
  const { error } = await supabase
    .from("services")
    .update({ is_active: false })
    .eq("id", serviceId);
  if (error) throw error;
}

export async function createMultiItemImportInDb(
  supabase: SupabaseClient,
  payload: {
    supplierId?: string;
    notes?: string;
    items: {
      productId: string;
      currentStock: number;
      qty: number;
      costPrice: number;
      batchCode: string;
      expiryDate?: string;
    }[];
  }
) {
  const orderCode = `PN-${Date.now().toString().slice(-6)}`;
  const totalCost = payload.items.reduce(
    (s, it) => s + it.qty * it.costPrice,
    0
  );

  const { data: po, error: poErr } = await supabase
    .from("purchase_orders")
    .insert({
      order_code: orderCode,
      supplier_id: payload.supplierId || null,
      total_cost: totalCost,
      notes: payload.notes?.trim() || null,
    })
    .select("id")
    .single();
  if (poErr) throw poErr;

  await Promise.all(
    payload.items.map((it) =>
      Promise.all([
        supabase.from("product_batches").insert({
          product_id: it.productId,
          purchase_order_id: po.id,
          batch_code: it.batchCode.trim() || orderCode,
          expiry_date: it.expiryDate || null,
          qty_remaining: it.qty,
          cost_price: it.costPrice,
        }),
        supabase
          .from("products")
          .update({
            stock_qty: it.currentStock + it.qty,
            cost_price: it.costPrice,
          })
          .eq("id", it.productId),
        supabase.from("inventory_logs").insert({
          product_id: it.productId,
          change_qty: it.qty,
          reason: `Nhập hàng ${orderCode}${
            it.expiryDate ? ` (HSD: ${it.expiryDate})` : ""
          }`,
        }),
      ])
    )
  );
}

export async function createSpaStyleInDb(
  supabase: SupabaseClient,
  payload: {
    breed: string;
    styleName: string;
    description: string;
    estimatedPrice: number;
    durationMinutes: number;
    imageUrl: string;
    is3d: boolean;
  }
) {
  const { error } = await supabase.from("spa_styles").insert({
    breed: payload.breed.trim(),
    style_name: payload.styleName.trim(),
    description: payload.description.trim() || null,
    estimated_price: payload.estimatedPrice,
    duration_minutes: payload.durationMinutes,
    image_url: payload.imageUrl,
    is_3d: payload.is3d,
  });
  if (error) throw error;
}

export async function deleteSpaStyleInDb(
  supabase: SupabaseClient,
  styleId: string
) {
  const { error } = await supabase
    .from("spa_styles")
    .delete()
    .eq("id", styleId);
  if (error) throw error;
}

export async function createCustomerPackageInDb(
  supabase: SupabaseClient,
  payload: {
    customerId: string;
    petId?: string;
    packageName: string;
    totalSessions: number;
    pricePaid: number;
    expiresAt?: string;
  }
) {
  const { error } = await supabase.from("customer_packages").insert({
    customer_id: payload.customerId,
    pet_id: payload.petId || null,
    package_name: payload.packageName.trim(),
    total_sessions: payload.totalSessions,
    used_sessions: 0,
    price_paid: payload.pricePaid,
    expires_at: payload.expiresAt || null,
  });
  if (error) throw error;
}

export async function usePackageSessionInDb(
  supabase: SupabaseClient,
  packageId: string,
  nextUsed: number
) {
  const { error } = await supabase
    .from("customer_packages")
    .update({ used_sessions: nextUsed })
    .eq("id", packageId);
  if (error) throw error;
}

export async function settleCustomerDebtInDb(
  supabase: SupabaseClient,
  customerId: string,
  payAmount: number,
  currentDebt: number
) {
  const nextDebt = Math.max(0, currentDebt - payAmount);
  const { error } = await supabase
    .from("customers")
    .update({ debt_amount: nextDebt })
    .eq("id", customerId);
  if (error) throw error;

  if (payAmount > 0) {
    const { data: cus } = await supabase
      .from("customers")
      .select("full_name")
      .eq("id", customerId)
      .maybeSingle();
    await supabase.from("cashflow_entries").insert({
      entry_type: "income",
      category: "sales",
      amount: payAmount,
      description: `Thu công nợ khách hàng — ${cus?.full_name ?? "Khách hàng"}`,
      entry_date: new Date().toISOString().slice(0, 10),
      customer_id: customerId,
    });
  }
}

export async function saveShopSettingsInDb(
  supabase: SupabaseClient,
  settings: ShopSettings
) {
  const { error } = await supabase.from("shop_settings").upsert({
    id: 1,
    shop_name: settings.shopName,
    phone: settings.phone,
    address: settings.address,
    bank_code: settings.bankCode,
    bank_account: settings.bankAccount,
    bank_owner: settings.bankOwner,
    telegram_bot_token: settings.telegramBotToken ?? "",
    telegram_chat_id: settings.telegramChatId ?? "",
    telegram_enabled: Boolean(settings.telegramEnabled),
    telegram_events: settings.telegramEvents ?? {
      invoice: true,
      cashflow: true,
      appointment: true,
      low_stock: true,
    },
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function savePrescriptionTemplateInDb(
  supabase: SupabaseClient,
  payload: {
    id?: string;
    name: string;
    diseaseGroup: string;
    notes?: string;
    items: PrescriptionTemplateItem[];
  }
) {
  if (payload.id) {
    const { error } = await supabase
      .from("prescription_templates")
      .update({
        name: payload.name.trim(),
        disease_group: payload.diseaseGroup.trim() || "Nội khoa",
        notes: payload.notes?.trim() || null,
        items: payload.items,
      })
      .eq("id", payload.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("prescription_templates").insert({
      name: payload.name.trim(),
      disease_group: payload.diseaseGroup.trim() || "Nội khoa",
      notes: payload.notes?.trim() || null,
      items: payload.items,
    });
    if (error) throw error;
  }
}

export async function deletePrescriptionTemplateInDb(
  supabase: SupabaseClient,
  id: string
) {
  const { error } = await supabase
    .from("prescription_templates")
    .update({ is_active: false })
    .eq("id", id);
  if (error) throw error;
}

export async function saveProductInDb(
  supabase: SupabaseClient,
  payload: {
    id?: string;
    sku: string;
    barcode?: string;
    name: string;
    category: "food" | "accessory" | "medicine" | "hygiene";
    costPrice: number;
    sellPrice: number;
    stockQty: number;
    lowStockThreshold: number;
    unit: string;
  }
) {
  if (payload.id) {
    const { error } = await supabase
      .from("products")
      .update({
        sku: payload.sku.trim() || null,
        barcode: payload.barcode?.trim() || null,
        name: payload.name.trim(),
        category: payload.category,
        cost_price: payload.costPrice,
        sell_price: payload.sellPrice,
        stock_qty: payload.stockQty,
        low_stock_threshold: payload.lowStockThreshold,
        unit: payload.unit.trim() || "cái",
      })
      .eq("id", payload.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from("products").insert({
    sku: payload.sku.trim() || `SP-${Date.now().toString().slice(-4)}`,
    barcode: payload.barcode?.trim() || null,
    name: payload.name.trim(),
    category: payload.category,
    cost_price: payload.costPrice,
    sell_price: payload.sellPrice,
    stock_qty: payload.stockQty,
    low_stock_threshold: payload.lowStockThreshold,
    unit: payload.unit.trim() || "cái",
  });
  if (error) throw error;
}

export async function deleteProductInDb(
  supabase: SupabaseClient,
  productId: string
) {
  const { error } = await supabase
    .from("products")
    .update({ is_active: false })
    .eq("id", productId);
  if (error) throw error;
}

export async function createSupplierInDb(
  supabase: SupabaseClient,
  payload: { name: string; phone: string; address: string }
) {
  const { error } = await supabase.from("suppliers").insert({
    name: payload.name.trim(),
    phone: payload.phone.trim() || null,
    address: payload.address.trim() || null,
  });
  if (error) throw error;
}

export async function createPurchaseImportInDb(
  supabase: SupabaseClient,
  payload: {
    supplierId?: string;
    productId: string;
    currentStock: number;
    qty: number;
    costPrice: number;
    batchCode: string;
    expiryDate?: string;
    notes?: string;
  }
) {
  const orderCode = `PN-${Date.now().toString().slice(-6)}`;
  const { data: po, error: poErr } = await supabase
    .from("purchase_orders")
    .insert({
      order_code: orderCode,
      supplier_id: payload.supplierId || null,
      total_cost: payload.qty * payload.costPrice,
      notes: payload.notes?.trim() || null,
    })
    .select("id")
    .single();
  if (poErr) throw poErr;

  await Promise.all([
    supabase.from("product_batches").insert({
      product_id: payload.productId,
      purchase_order_id: po.id,
      batch_code: payload.batchCode.trim() || orderCode,
      expiry_date: payload.expiryDate || null,
      qty_remaining: payload.qty,
      cost_price: payload.costPrice,
    }),
    supabase
      .from("products")
      .update({
        stock_qty: payload.currentStock + payload.qty,
        cost_price: payload.costPrice,
      })
      .eq("id", payload.productId),
    supabase.from("inventory_logs").insert({
      product_id: payload.productId,
      change_qty: payload.qty,
      reason: `Nhập hàng ${orderCode}${payload.expiryDate ? ` (HSD: ${payload.expiryDate})` : ""}`,
    }),
  ]);
}

export async function createCashflowEntryInDb(
  supabase: SupabaseClient,
  payload: {
    entryType: "income" | "expense";
    category: string;
    amount: number;
    description: string;
    entryDate: string; // YYYY-MM-DD
  }
) {
  const { error } = await supabase.from("cashflow_entries").insert({
    entry_type: payload.entryType,
    category: payload.category,
    amount: payload.amount,
    description: payload.description.trim() || null,
    entry_date: payload.entryDate,
  });
  if (error) throw error;
}

export async function deleteCashflowEntryInDb(
  supabase: SupabaseClient,
  entryId: string
) {
  const { error } = await supabase
    .from("cashflow_entries")
    .delete()
    .eq("id", entryId);
  if (error) throw error;
}

export async function updateStaffCompensationInDb(
  supabase: SupabaseClient,
  staffId: string,
  baseSalary: number,
  commissionRate: number
) {
  const { error } = await supabase
    .from("staff")
    .update({
      base_salary: baseSalary,
      commission_rate: commissionRate,
    })
    .eq("id", staffId);
  if (error) throw error;
}

export async function deleteSupplierInDb(
  supabase: SupabaseClient,
  supplierId: string
) {
  const { error } = await supabase
    .from("suppliers")
    .delete()
    .eq("id", supplierId);
  if (error) throw error;
}

export async function saveRolePermissionsInDb(
  supabase: SupabaseClient,
  role: StaffRole,
  label: string,
  allowedTabs: string[],
  canEdit: boolean,
  canDelete: boolean
) {
  const { error } = await supabase.from("role_permissions").upsert({
    role,
    label,
    allowed_tabs: allowedTabs,
    can_edit: canEdit,
    can_delete: canDelete,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function createStaffRecordInDb(
  supabase: SupabaseClient,
  payload: {
    fullName: string;
    email: string;
    phone: string;
    role: StaffRole;
  }
) {
  const colors: Record<StaffRole, string> = {
    admin: "#2563eb",
    owner: "#0284c7",
    vet: "#7c3aed",
    groomer: "#ec4899",
    cashier: "#f59e0b",
  };
  const { error } = await supabase.from("staff").insert({
    full_name: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim() || null,
    role: payload.role,
    avatar_color: colors[payload.role],
  });
  if (error) throw error;
}

export async function updateStaffRoleInDb(
  supabase: SupabaseClient,
  staffId: string,
  role: StaffRole
) {
  const { error } = await supabase
    .from("staff")
    .update({ role })
    .eq("id", staffId);
  if (error) throw error;
}

export async function updateStaffProfileInDb(
  supabase: SupabaseClient,
  staffId: string,
  payload: {
    fullName: string;
    email: string;
    phone: string;
    role: StaffRole;
  }
) {
  const { error } = await supabase
    .from("staff")
    .update({
      full_name: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase() || null,
      phone: payload.phone.trim() || null,
      role: payload.role,
    })
    .eq("id", staffId);
  if (error) throw error;
}

export async function deleteStaffInDb(
  supabase: SupabaseClient,
  staffId: string
) {
  const { error } = await supabase
    .from("staff")
    .update({ is_active: false })
    .eq("id", staffId);
  if (error) throw error;
}

export async function updateReminderStatusInDb(
  supabase: SupabaseClient,
  reminderId: string,
  status: ReminderItem["status"]
) {
  const { error } = await supabase
    .from("reminders")
    .update({
      status,
      sent_at: status === "sent" ? new Date().toISOString() : undefined,
    })
    .eq("id", reminderId);
  if (error) throw error;
}
