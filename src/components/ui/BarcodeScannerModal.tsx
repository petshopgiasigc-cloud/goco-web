"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ScanBarcode } from "lucide-react";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

export default function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState("Đang khởi động camera...");
  const [manualCode, setManualCode] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setStatus("Trình duyệt không hỗ trợ camera. Hãy nhập mã vạch thủ công bên dưới.");
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts?: { formats?: string[] }) => {
              detect: (src: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
            };
          }
        ).BarcodeDetector;

        if (!BarcodeDetectorCtor) {
          setStatus(
            "Camera đã bật nhưng trình duyệt này chưa hỗ trợ tự đọc mã vạch (iOS Safari). Hãy dùng máy quét USB/Bluetooth hoặc nhập mã bên dưới."
          );
          return;
        }

        const detector = new BarcodeDetectorCtor({
          formats: ["ean_13", "ean_8", "code_128", "code_39", "qr_code", "upc_a"],
        });
        setStatus("Đưa mã vạch sản phẩm vào giữa khung hình...");

        timer = setInterval(async () => {
          if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            const code = barcodes[0]?.rawValue?.trim();
            if (code) {
              if (timer) clearInterval(timer);
              onDetected(code);
              onClose();
            }
          } catch {
            // ignore frame detection error
          }
        }, 350);
      } catch {
        setStatus("Không thể mở camera (hãy cấp quyền Camera hoặc nhập mã thủ công).");
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [open, onClose, onDetected]);

  return (
    <SpringModal open={open} onClose={onClose} title="Quét mã vạch sản phẩm">
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-2xl bg-slate-950">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-56 w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-28 w-56 rounded-xl border-2 border-blue-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <Camera className="h-4 w-4 shrink-0 text-blue-500" />
          {status}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualCode.trim()) return;
            onDetected(manualCode.trim());
            setManualCode("");
            onClose();
          }}
          className="flex gap-2"
        >
          <input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Hoặc gõ / bắn mã vạch, SKU..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="btn-press inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            <ScanBarcode className="h-4 w-4" />
            Thêm
          </button>
        </form>
      </div>
    </SpringModal>
  );
}
