export type StaffRole = "admin" | "vet" | "groomer" | "cashier";

export interface StaffMember {
  id: string;
  fullName: string;
  role: StaffRole;
  phone: string;
  avatarColor: string;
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
  timeSlot: string;
  staffId: string;
  customerName: string;
  phone: string;
  petName: string;
  petSpecies: "dog" | "cat" | "other";
  serviceName: string;
  category: "clinic" | "vaccine" | "spa";
  status: "scheduled" | "checked_in" | "completed";
}

export interface MedicalRecord {
  id: string;
  petId: string;
  petName: string;
  ownerName: string;
  visitDate: string;
  type: "exam" | "vaccine" | "deworm" | "spa_note";
  vetName: string;
  diagnosis: string;
  medicineOrVaccine: string;
  nextDueDate?: string;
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
  sellPrice: number;
  stockQty: number;
  lowStockThreshold: number;
  unit: string;
}

export interface ReminderItem {
  id: string;
  customerName: string;
  phone: string;
  petName: string;
  reason: string;
  daysSinceLast: number;
  dueDate: string;
  promoCode: string;
  discountPercent: number;
  status: "due" | "sent" | "booked";
}

export interface MonthlyReport {
  month: string;
  returnRate: number;
  appointments: number;
  revenueMillion: number;
  adSpendMillion: number;
}
