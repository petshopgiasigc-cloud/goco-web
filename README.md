# Gocopet — Hệ thống Quản lý Phòng khám Thú y & Petshop

Ứng dụng web quản lý nội bộ cho **Phòng khám Thú y & Petshop Gocopet**, xây dựng bằng **Next.js (App Router) + Tailwind CSS + Supabase (Free) + Vercel**.

## Các phân hệ chính
1. **Tổng quan (Dashboard):** Theo dõi nhanh lịch hẹn hôm nay, tỉ lệ khách quay lại, chuồng đang lưu trú, cảnh báo tồn kho và danh sách khách đến kỳ.
2. **Lịch hẹn (Booking Grid):** Lưới lịch trực quan theo khung giờ và Bác sĩ/Groomer để xếp lịch từ Zalo/Facebook không bị trùng giờ.
3. **Khách hàng & Thú cưng (CRM + Bệnh án):** Hồ sơ chủ nuôi, thú cưng, lịch sử khám bệnh, mũi tiêm vắc-xin và ngày tái chủng.
4. **Lưu chuồng (Pet Hotel):** Quản lý tình trạng phòng/chuồng trống, đang ở, cần dọn vệ sinh và ghi chú ăn uống.
5. **Bán hàng & Kho (POS Petshop):** Bán sản phẩm, tự động trừ tồn kho, áp mã giảm giá và xuất hóa đơn.
6. **Nhắc hẹn & Khuyến mãi:** Tự động lọc khách đến kỳ tiêm phòng/tẩy giun/spa, tạo sẵn mẫu tin nhắn kèm mã giảm giá để copy gửi Zalo/FB.
7. **Báo cáo & Chi phí Ads:** Theo dõi tỉ lệ khách quay lại, doanh thu và chi phí quảng cáo theo tháng.

## Hướng dẫn chạy trên máy với VS Code

### 1. Mở dự án
Mở thư mục `D:\Web-Gocopet` bằng **Visual Studio Code**.

### 2. Chạy thử ngay (chế độ dữ liệu mẫu)
Mở Terminal trong VS Code (`Ctrl + ~`) và chạy:
```bash
npm.cmd run dev
```
Sau đó truy cập: `http://localhost:3000`

### 3. Kết nối Database miễn phí trên Supabase
1. Đăng nhập [supabase.com](https://supabase.com) và tạo một Project mới (Free tier).
2. Vào **SQL Editor -> New query**, mở file `supabase/schema.sql`, copy toàn bộ nội dung và bấm **Run**.
3. Tạo file `.env.local` ở thư mục gốc (copy từ `.env.example`) và điền 2 thông số từ **Project Settings -> API**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
   ```
4. Khởi động lại `npm.cmd run dev`.

### 4. Deploy miễn phí lên Vercel
1. Đẩy mã nguồn lên GitHub.
2. Vào [vercel.com](https://vercel.com) -> **Add New Project** -> Import repo `Web-Gocopet`.
3. Thêm 2 biến môi trường `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong phần **Environment Variables**.
4. Bấm **Deploy**.
