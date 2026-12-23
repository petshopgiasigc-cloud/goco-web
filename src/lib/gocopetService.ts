import type { SupabaseClient } from "@supabase/supabase-js";
import {
  Appointment,
  BoardingRoom,
  Customer,
  MedicalRecord,
  Product,
  ReminderItem,
  StaffMember,
} from "@/types/database";

export interface GocopetSnapshot {
  staff: StaffMember[];
  appointments: Appointment[];
  customers: Customer[];
  medicalRecords: MedicalRecord[];
  rooms: BoardingRoom[];
  products: Product[];
  reminders: ReminderItem[];
}

function formatDateVi(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN");
}

function normalizeTimeSlot(timeStr?: string | null): string {
  if (!timeStr) return "08:30";
  return timeStr.slice(0, 5);
}

/**
 * Tải song song toàn bộ dữ liệu bằng Promise.all để tốc độ phản hồi nhanh nhất
 */
export async function fetchAllGocopetData(
  supabase: SupabaseClient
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
  ] = await Promise.all([
    supabase
      .from("staff")
      .select("id, full_name, role, phone, avatar_color")
      .eq("is_active", true)
      .order("created_at"),
    supabase
      .from("customers")
      .select("id, full_name, phone, zalo_or_fb")
      .order("created_at", { ascending: false }),
    supabase
      .from("pets")
      .select("id, customer_id, name, species, breed, weight_kg, allergies"),
    supabase.from("services").select("id, name, category, price"),
    supabase
      .from("appointments")
      .select(
        "id, customer_id, pet_id, staff_id, service_id, appointment_date, start_time, status"
      )
      .order("start_time"),
    supabase
      .from("medical_records")
      .select(
        "id, pet_id, vet_id, visit_date, record_type, diagnosis, vaccine_or_medicine, next_due_date"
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
    supabase
      .from("products")
      .select(
        "id, sku, name, category, sell_price, stock_qty, low_stock_threshold, unit"
      )
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("reminders")
      .select(
        "id, customer_id, pet_id, reason, due_date, promo_code, discount_percent, status"
      )
      .order("due_date"),
  ]);

  const staff: StaffMember[] = (staffRes.data ?? []).map((s) => ({
    id: s.id,
    fullName: s.full_name,
    role: s.role,
    phone: s.phone ?? "",
    avatarColor: s.avatar_color ?? "#0284c7",
  }));

  const staffMap = new Map(staff.map((s) => [s.id, s]));
  const serviceMap = new Map((servicesRes.data ?? []).map((s) => [s.id, s]));
  const rawPets = petsRes.data ?? [];
  const rawCustomers = customersRes.data ?? [];
  const petMap = new Map(rawPets.map((p) => [p.id, p]));
  const customerMap = new Map(rawCustomers.map((c) => [c.id, c]));

  const customers: Customer[] = rawCustomers.map((c) => ({
    id: c.id,
    fullName: c.full_name,
    phone: c.phone,
    zaloOrFb: c.zalo_or_fb ?? "Chưa cập nhật",
    totalVisits: 1,
    totalSpent: 0,
    pets: rawPets
      .filter((p) => p.customer_id === c.id)
      .map((p) => ({
        id: p.id,
        customerId: p.customer_id,
        name: p.name,
        species: p.species,
        breed: p.breed ?? "Chưa rõ giống",
        weightKg: Number(p.weight_kg ?? 0),
        ageText: "Đang theo dõi",
        allergies: p.allergies ?? undefined,
        lastVisit: formatDateVi(new Date().toISOString()),
      })),
  }));

  const appointments: Appointment[] = (appointmentsRes.data ?? []).map((a) => {
    const cus = customerMap.get(a.customer_id);
    const pet = a.pet_id ? petMap.get(a.pet_id) : undefined;
    const svc = a.service_id ? serviceMap.get(a.service_id) : undefined;
    const rawCat = svc?.category;
    const cat: Appointment["category"] =
      rawCat === "vaccine" || rawCat === "spa" ? rawCat : "clinic";
    const status: Appointment["status"] =
      a.status === "completed" || a.status === "checked_in"
        ? a.status
        : "scheduled";

    return {
      id: a.id,
      timeSlot: normalizeTimeSlot(a.start_time),
      staffId: a.staff_id ?? staff[0]?.id ?? "",
      customerName: cus?.full_name ?? "Khách vãng lai",
      phone: cus?.phone ?? "",
      petName: pet?.name ?? "Thú cưng",
      petSpecies: pet?.species ?? "dog",
      serviceName: svc?.name ?? "Khám tổng quát",
      category: cat,
      status,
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
      type: m.record_type === "surgery" ? "exam" : m.record_type,
      vetName: vet?.fullName ?? "Bác sĩ Gocopet",
      diagnosis: m.diagnosis ?? "",
      medicineOrVaccine: m.vaccine_or_medicine ?? "",
      nextDueDate: m.next_due_date ? formatDateVi(m.next_due_date) : undefined,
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
    name: p.name,
    category: p.category === "other" ? "accessory" : p.category,
    sellPrice: Number(p.sell_price ?? 0),
    stockQty: Number(p.stock_qty ?? 0),
    lowStockThreshold: Number(p.low_stock_threshold ?? 5),
    unit: p.unit ?? "cái",
  }));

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
      promoCode: r.promo_code ?? "GOCOPET10",
      discountPercent: Number(r.discount_percent ?? 10),
      status: r.status === "dismissed" ? "sent" : r.status,
    };
  });

  return {
    staff,
    appointments,
    customers,
    medicalRecords,
    rooms,
    products,
    reminders,
  };
}

export async function createAppointmentInDb(
  supabase: SupabaseClient,
  item: Appointment
) {
  const cleanPhone = item.phone.replace(/\s+/g, "") || `09${Date.now().toString().slice(-8)}`;

  // 1. Tìm hoặc tạo khách hàng theo SĐT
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

  // 2. Tìm hoặc tạo thú cưng
  const { data: existingPet } = await supabase
    .from("pets")
    .select("id")
    .eq("customer_id", customerId)
    .eq("name", item.petName)
    .maybeSingle();

  let petId = existingPet?.id;
  if (!petId) {
    const { data: newPet, error } = await supabase
      .from("pets")
      .insert({
        customer_id: customerId,
        name: item.petName,
        species: item.petSpecies,
      })
      .select("id")
      .single();
    if (error) throw error;
    petId = newPet.id;
  }

  // 3. Khớp dịch vụ theo tên gần đúng
  const { data: svc } = await supabase
    .from("services")
    .select("id")
    .ilike("name", `%${item.serviceName.split(" ")[0]}%`)
    .limit(1)
    .maybeSingle();

  const today = new Date().toISOString().slice(0, 10);
  const { error: apptError } = await supabase.from("appointments").insert({
    customer_id: customerId,
    pet_id: petId,
    staff_id: item.staffId || null,
    service_id: svc?.id ?? null,
    appointment_date: today,
    start_time: item.timeSlot,
    status: "scheduled",
  });
  if (apptError) throw apptError;
}

export async function updateBoardingRoomStatusInDb(
  supabase: SupabaseClient,
  roomId: string,
  nextStatus: "available" | "occupied" | "cleaning"
) {
  const { error } = await supabase
    .from("boarding_rooms")
    .update({ status: nextStatus })
    .eq("id", roomId);
  if (error) throw error;
}

export async function checkoutPosInDb(
  supabase: SupabaseClient,
  cart: Record<string, number>,
  products: Product[],
  discountPercent: number
) {
  const items = Object.entries(cart)
    .map(([id, qty]) => {
      const p = products.find((x) => x.id === id);
      return p ? { product: p, qty } : null;
    })
    .filter(Boolean) as { product: Product; qty: number }[];

  if (items.length === 0) return;

  const subtotal = items.reduce((s, i) => s + i.product.sellPrice * i.qty, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const totalAmount = subtotal - discountAmount;
  const invoiceCode = `HD-${Date.now().toString().slice(-6)}`;

  const { data: invoice, error: invError } = await supabase
    .from("invoices")
    .insert({
      invoice_code: invoiceCode,
      subtotal,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      payment_method: "cash",
      status: "paid",
    })
    .select("id")
    .single();
  if (invError) throw invError;

  await supabase.from("invoice_items").insert(
    items.map(({ product, qty }) => ({
      invoice_id: invoice.id,
      item_type: "product",
      ref_id: product.id,
      item_name: product.name,
      qty,
      unit_price: product.sellPrice,
      line_total: product.sellPrice * qty,
    }))
  );

  await Promise.all(
    items.map(({ product, qty }) =>
      Promise.all([
        supabase
          .from("products")
          .update({ stock_qty: Math.max(0, product.stockQty - qty) })
          .eq("id", product.id),
        supabase.from("inventory_logs").insert({
          product_id: product.id,
          change_qty: -qty,
          reason: `Bán hàng POS (${invoiceCode})`,
        }),
      ])
    )
  );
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
