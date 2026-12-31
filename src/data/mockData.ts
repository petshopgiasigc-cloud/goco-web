import { SpaStyleItem } from "@/types/database";

export function formatNumberDots(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? "-" : "";
  return sign + Math.abs(safe).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatVnd(amount: number): string {
  return formatNumberDots(amount) + "đ";
}

export const TIME_SLOTS = [
  "07:30",
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
];

export const INITIAL_SPA_STYLES: SpaStyleItem[] = [
  {
    id: "sp-1",
    breed: "Poodle",
    styleName: "Teddy Bear (Mặt gấu tròn)",
    description:
      "Tỉa mặt tròn bông như gấu bông, chân ống suông, giữ ấm và dễ thương.",
    estimatedPrice: 350000,
    durationMinutes: 90,
    imageUrl: "/spa-styles/poodle-teddy.jpg",
    is3d: true,
  },
  {
    id: "sp-2",
    breed: "Phóc sóc (Pomeranian)",
    styleName: "Kiểu Boo (Gấu bông tròn)",
    description:
      "Cắt ngắn gọn toàn thân tạo dáng tròn xoe như chú gấu nhỏ, mát mẻ dễ chải lông.",
    estimatedPrice: 320000,
    durationMinutes: 75,
    imageUrl: "/spa-styles/pom-boo.jpg",
    is3d: true,
  },
  {
    id: "sp-3",
    breed: "Corgi",
    styleName: "Tỉa mông trái đào (Peach Butt)",
    description:
      "Tỉa gọn viền bụng, chân và tạo hình mông trái đào tròn căng đặc trưng của Corgi.",
    estimatedPrice: 300000,
    durationMinutes: 75,
    imageUrl: "/spa-styles/corgi-peach.jpg",
    is3d: true,
  },
  {
    id: "sp-4",
    breed: "Mèo Anh / Ba Tư",
    styleName: "Cắt kiểu Sư tử (Lion Cut)",
    description:
      "Cạo gọn lông thân chống rối/nóng, giữ bờm cổ tròn, tất chân và chóp đuôi.",
    estimatedPrice: 350000,
    durationMinutes: 90,
    imageUrl: "/spa-styles/cat-lion.jpg",
    is3d: true,
  },
];
