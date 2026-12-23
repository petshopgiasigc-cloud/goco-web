-- ============================================================
-- GOCOPET - HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y & PETSHOP
-- Chạy file này trong Supabase -> SQL Editor -> New Query -> Run
-- ============================================================

-- 1. Bảng Nhân viên (Bác sĩ thú y, Groomer/Spa, Thu ngân, Admin)
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  role text not null check (role in ('admin', 'vet', 'groomer', 'cashier')),
  phone text,
  avatar_color text default '#0ea5e9',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Bảng Khách hàng (Chủ nuôi)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique,
  zalo_or_fb text,
  address text,
  source text default 'walk_in', -- walk_in, facebook, zalo, tiktok, referral
  notes text,
  created_at timestamptz not null default now()
);

-- 3. Bảng Thú cưng
create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null,
  species text not null check (species in ('dog', 'cat', 'other')),
  breed text,
  gender text check (gender in ('male', 'female', 'unknown')) default 'unknown',
  birth_date date,
  weight_kg numeric(5,2),
  allergies text,
  notes text,
  created_at timestamptz not null default now()
);

-- 4. Bảng Dịch vụ (Khám, Tiêm phòng, Spa/Cắt tỉa, Lưu chuồng)
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('clinic', 'vaccine', 'spa', 'boarding')),
  price numeric(12,0) not null default 0,
  duration_minutes int not null default 30,
  default_cycle_days int, -- Chu kỳ nhắc hẹn tự động (VD: Spa 25 ngày, Tẩy giun 90 ngày, Vaccine 365 ngày)
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Bảng Lịch hẹn (Booking Grid theo khung giờ & Bác sĩ/Groomer)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  pet_id uuid references public.pets(id) on delete set null,
  staff_id uuid references public.staff(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  appointment_date date not null,
  start_time time not null,
  end_time time,
  status text not null default 'scheduled' check (status in ('scheduled', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show')),
  notes text,
  created_at timestamptz not null default now()
);

-- 6. Bảng Bệnh án & Lịch sử tiêm phòng
create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  vet_id uuid references public.staff(id) on delete set null,
  visit_date date not null default current_date,
  record_type text not null check (record_type in ('exam', 'vaccine', 'deworm', 'surgery', 'spa_note')),
  weight_kg numeric(5,2),
  temperature_c numeric(4,1),
  symptoms text,
  diagnosis text,
  vaccine_or_medicine text,
  next_due_date date, -- Ngày tái chủng / tái khám / tẩy giun tiếp theo
  notes text,
  created_at timestamptz not null default now()
);

-- 7. Bảng Phòng / Chuồng lưu trú (Pet Hotel)
create table if not exists public.boarding_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  room_type text not null check (room_type in ('standard', 'vip', 'isolation')),
  daily_rate numeric(12,0) not null default 150000,
  status text not null default 'available' check (status in ('available', 'occupied', 'cleaning', 'maintenance'))
);

-- 8. Bảng Lượt lưu chuồng
create table if not exists public.boarding_stays (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.boarding_rooms(id) on delete restrict,
  pet_id uuid not null references public.pets(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  check_in_at timestamptz not null default now(),
  expected_check_out_at timestamptz not null,
  actual_check_out_at timestamptz,
  feeding_notes text,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- 9. Bảng Sản phẩm Petshop & Thuốc bán lẻ
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique,
  name text not null,
  category text not null check (category in ('food', 'accessory', 'medicine', 'hygiene', 'other')),
  cost_price numeric(12,0) not null default 0,
  sell_price numeric(12,0) not null default 0,
  stock_qty int not null default 0,
  low_stock_threshold int not null default 5,
  unit text not null default 'cái',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 10. Bảng Nhật ký nhập / xuất kho
create table if not exists public.inventory_logs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  change_qty int not null, -- dương là nhập, âm là xuất/bán
  reason text not null,
  staff_id uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 11. Bảng Hóa đơn thanh toán (gộp dịch vụ + sản phẩm + lưu chuồng)
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_code text unique not null,
  customer_id uuid references public.customers(id) on delete set null,
  staff_id uuid references public.staff(id) on delete set null,
  subtotal numeric(12,0) not null default 0,
  discount_code text,
  discount_amount numeric(12,0) not null default 0,
  total_amount numeric(12,0) not null default 0,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'transfer', 'card')),
  status text not null default 'paid' check (status in ('paid', 'unpaid', 'refunded')),
  created_at timestamptz not null default now()
);

-- 12. Bảng Chi tiết hóa đơn
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  item_type text not null check (item_type in ('service', 'product', 'boarding')),
  ref_id uuid,
  item_name text not null,
  qty int not null default 1,
  unit_price numeric(12,0) not null default 0,
  line_total numeric(12,0) not null default 0
);

-- 13. Bảng Nhắc hẹn khách cũ & Mã khuyến mãi
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  pet_id uuid references public.pets(id) on delete set null,
  reason text not null, -- VD: Tái chủng Vaccine 7 bệnh, Cắt tỉa lông định kỳ
  due_date date not null,
  promo_code text,
  discount_percent int default 0,
  status text not null default 'due' check (status in ('due', 'sent', 'booked', 'dismissed')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- 14. Bảng Chi phí quảng cáo theo tháng (giống tab Báo cáo trong video)
create table if not exists public.marketing_costs (
  id uuid primary key default gen_random_uuid(),
  month_key text not null unique, -- định dạng YYYY-MM, VD: 2026-12
  ad_spend numeric(12,0) not null default 0,
  new_customers_from_ads int not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- BẬT ROW LEVEL SECURITY (RLS) - CHỈ NHÂN VIÊN ĐĂNG NHẬP ĐƯỢC TRUY CẬP
-- ============================================================
alter table public.staff enable row level security;
alter table public.customers enable row level security;
alter table public.pets enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.medical_records enable row level security;
alter table public.boarding_rooms enable row level security;
alter table public.boarding_stays enable row level security;
alter table public.products enable row level security;
alter table public.inventory_logs enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.reminders enable row level security;
alter table public.marketing_costs enable row level security;

-- Policy cho phép tất cả tài khoản nhân viên đã đăng nhập Supabase Auth thao tác nội bộ
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'staff','customers','pets','services','appointments','medical_records',
    'boarding_rooms','boarding_stays','products','inventory_logs',
    'invoices','invoice_items','reminders','marketing_costs'
  ]
  loop
    execute format('drop policy if exists "Authenticated full access" on public.%I;', tbl);
    execute format('create policy "Authenticated full access" on public.%I for all to authenticated using (true) with check (true);', tbl);
  end loop;
end $$;

-- ============================================================
-- DỮ LIỆU MẪU BAN ĐẦU (SEED DATA) ĐỂ TEST NGAY
-- ============================================================
insert into public.staff (full_name, role, phone, avatar_color) values
  ('BS. Minh Quân', 'vet', '0901112233', '#0284c7'),
  ('BS. Thu Hà', 'vet', '0902223344', '#7c3aed'),
  ('Lan Anh (Spa)', 'groomer', '0903334455', '#ec4899'),
  ('Hoàng Nam (Spa)', 'groomer', '0904445566', '#f59e0b')
on conflict do nothing;

insert into public.services (name, category, price, duration_minutes, default_cycle_days) values
  ('Khám tổng quát', 'clinic', 150000, 30, 180),
  ('Tiêm Vaccine 7 bệnh (Chó)', 'vaccine', 280000, 30, 365),
  ('Tiêm Vaccine 4 bệnh (Mèo)', 'vaccine', 260000, 30, 365),
  ('Tẩy giun & Nhỏ ve rận', 'vaccine', 120000, 15, 90),
  ('Tắm vệ sinh & Sấy chải', 'spa', 180000, 60, 14),
  ('Combo Cắt tỉa tạo kiểu Spa', 'spa', 350000, 90, 30)
on conflict do nothing;

insert into public.boarding_rooms (room_code, room_type, daily_rate, status) values
  ('P-01', 'standard', 150000, 'occupied'),
  ('P-02', 'standard', 150000, 'available'),
  ('P-03', 'standard', 150000, 'occupied'),
  ('VIP-01', 'vip', 280000, 'occupied'),
  ('VIP-02', 'vip', 280000, 'available'),
  ('CL-01', 'isolation', 220000, 'cleaning')
on conflict do nothing;

insert into public.products (sku, name, category, cost_price, sell_price, stock_qty, low_stock_threshold, unit) values
  ('FOOD-01', 'Hạt Royal Canin Poodle Adult 1.5kg', 'food', 310000, 395000, 14, 5, 'túi'),
  ('FOOD-02', 'Pate Whiskas Cá Biển 80g', 'food', 11000, 16000, 48, 15, 'gói'),
  ('MED-01', 'NexGard Spectra (Nhỏ/Nhai trị ve giun)', 'medicine', 210000, 290000, 3, 5, 'viên'),
  ('ACC-01', 'Vòng cổ chống liếm size M', 'accessory', 45000, 85000, 9, 4, 'cái'),
  ('HYG-01', 'Sữa tắm SOS khử mùi lông trắng 530ml', 'hygiene', 95000, 155000, 2, 5, 'chai')
on conflict do nothing;

-- ============================================================
-- TỐI ƯU TỐC ĐỘ TRUY VẤN (INDEXES) CHO LỊCH HẸN, TÌM KHÁCH, NHẮC HẸN
-- ============================================================
create index if not exists idx_appointments_date_staff on public.appointments (appointment_date, staff_id);
create index if not exists idx_customers_phone on public.customers (phone);
create index if not exists idx_pets_customer_id on public.pets (customer_id);
create index if not exists idx_medical_records_pet_due on public.medical_records (pet_id, next_due_date);
create index if not exists idx_reminders_status_due on public.reminders (status, due_date);
create index if not exists idx_boarding_stays_active on public.boarding_stays (status, room_id);
create index if not exists idx_invoices_created_at on public.invoices (created_at desc);

-- ============================================================
-- BẬT REALTIME CHO LỊCH HẸN & LƯU CHUỒNG (ĐỒNG BỘ TỨC THÌ NHIỀU MÁY)
-- ============================================================
alter publication supabase_realtime add table public.appointments;
alter publication supabase_realtime add table public.boarding_rooms;

