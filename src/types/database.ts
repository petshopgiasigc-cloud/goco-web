export type StaffRole = "admin" | "owner" | "vet" | "groomer" | "cashier";

export interface StaffMember {
  id: string;
  fullName: string;
  role: StaffRole;
  email?: string;
  phone: string;
  avatarColor: string;
  baseSalary?: number;
  commissionRate?: number;
}

export interface RolePermission {
  role: StaffRole;
  label: string;
  allowedTabs: string[];
  canEdit: boolean;
  canDelete: boolean;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: "clinic" | "vaccine" | "injection" | "spa" | "boarding";
  price: number;
  durationMinutes: number;
}

export interface Pet {
  id: string;
  customerId: string;
  name: string;
  species: "dog" | "cat" | "other";
  breed: string;
  weightKg: number;
  ageText: string;
  allergies?: string;
  photoUrl?: string;
  lastVisit: string;
  nextVaccineDate?: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  zaloOrFb: string;
  address?: string;
  debtAmount?: number;
  totalVisits: number;
  totalSpent: number;
  pets: Pet[];
}

export interface Appointment {
  id: string;
  customerId?: string;
  petId?: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string;
  staffId: string;
  customerName: string;
  phone: string;
  petName: string;
  petSpecies: "dog" | "cat" | "other";
  petCount: number;
  serviceName: string;
  category: "clinic" | "vaccine" | "spa" | "surgery";
  status: "scheduled" | "picked_up" | "checked_in" | "completed";
  isPickup?: boolean;
  notes?: string;
  mapLink?: string;
  pickupAddress?: string;
}

export interface MedicalRecord {
  id: string;
  petId: string;
  petName: string;
  ownerName: string;
  visitDate: string;
  visitDateIso: string; // YYYY-MM-DD
  type: "exam" | "vaccine" | "deworm" | "spa_note";
  vetName: string;
  symptoms?: string;
  diagnosis: string;
  medicineOrVaccine: string;
  nextDueDate?: string;
  notes?: string;
}

export interface BoardingRoom {
  id: string;
  roomCode: string;
  roomType: "standard" | "vip" | "isolation";
  dailyRate: number;
  status: "available" | "occupied" | "cleaning";
  petId?: string;
  petName?: string;
  ownerName?: string;
  checkIn?: string;
  checkOut?: string;
  feedingNotes?: string;
}

export interface Product {
  id: string;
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

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
}

export interface ProductBatch {
  id: string;
  productId: string;
  purchaseOrderId?: string;
  productName: string;
  batchCode: string;
  expiryDate?: string;
  expiryDateIso?: string; // YYYY-MM-DD
  qtyRemaining: number;
  costPrice: number;
}

export interface PurchaseOrderRecord {
  id: string;
  orderCode: string;
  supplierName: string;
  totalCost: number;
  notes?: string;
  createdAt: string;
  createdDateIso: string; // YYYY-MM-DD
  items: {
    productName: string;
    batchCode: string;
    expiryDate?: string;
    qty: number;
    costPrice: number;
    lineTotal: number;
  }[];
}

export interface InventoryLogItem {
  id: string;
  productId: string;
  productName: string;
  changeQty: number;
  reason: string;
  createdAt: string;
  createdDateIso: string; // YYYY-MM-DD
}

export interface ReminderItem {
  id: string;
  customerName: string;
  phone: string;
  petName: string;
  reason: string;
  daysSinceLast: number;
  dueDate: string;
  dueDateIso: string; // YYYY-MM-DD
  promoCode: string;
  discountPercent: number;
  status: "due" | "sent" | "booked";
}

export interface InvoiceRecord {
  id: string;
  invoiceCode: string;
  customerName: string;
  customerId?: string;
  docType: "invoice" | "order";
  serviceTag: "retail" | "medical" | "surgery" | "delivery";
  notes?: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: "cash" | "transfer" | "card";
  status: "paid" | "unpaid" | "refunded";
  createdAt: string;
  createdDateIso: string; // YYYY-MM-DD
  items: {
    refId?: string;
    itemType: "service" | "product" | "boarding";
    itemName: string;
    qty: number;
    unitPrice: number;
    lineTotal: number;
  }[];
}

export interface SpaStyleItem {
  id: string;
  breed: string;
  styleName: string;
  description: string;
  estimatedPrice: number;
  durationMinutes: number;
  imageUrl: string;
  is3d: boolean;
}

export interface CustomerPackage {
  id: string;
  customerId: string;
  customerName: string;
  petName?: string;
  packageName: string;
  totalSessions: number;
  usedSessions: number;
  pricePaid: number;
  expiresAt?: string;
}

export interface PrescriptionTemplateItem {
  itemType: "service_group" | "service" | "product";
  /** Tên thuốc gốc (khi itemType = "service_group", VD: "GC Cefotaxime") hoặc tên món */
  baseName: string;
  /** ID dịch vụ hoặc sản phẩm cố định (khi không chia theo cân nặng) */
  refId?: string;
  qty: number;
}

export interface PrescriptionTemplate {
  id: string;
  name: string;
  diseaseGroup: string;
  notes?: string;
  items: PrescriptionTemplateItem[];
}

export interface TelegramEventConfig {
  invoice: boolean;
  cashflow: boolean;
  appointment: boolean;
  low_stock: boolean;
}

export interface ShopSettings {
  shopName: string;
  phone: string;
  address: string;
  bankCode: string;
  bankAccount: string;
  bankOwner: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  telegramEnabled?: boolean;
  telegramEvents?: TelegramEventConfig;
}

export interface MonthlyReport {
  month: string;
  returnRate: number;
  appointments: number;
  revenueMillion: number;
  adSpendMillion: number;
}

export interface CashflowEntry {
  id: string;
  entryType: "income" | "expense";
  category: string;
  amount: number;
  description: string;
  entryDate: string;
  entryDateIso: string; // YYYY-MM-DD
  invoiceId?: string;
  invoiceCode?: string;
  customerId?: string;
  customerName?: string;
}
