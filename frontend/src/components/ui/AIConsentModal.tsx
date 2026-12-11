import React from "react";
import { Mic } from "lucide-react";

interface AIConsentModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function AIConsentModal({ isOpen, onAccept, onDecline }: AIConsentModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/45">
      <div className="card max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto p-6" role="dialog" aria-modal="true" aria-labelledby="scoring-consent-title">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-mint text-brand-primary">
          <Mic size={26} />
        </div>
        <h3 id="scoring-consent-title" className="notebook-heading">
          Quyền riêng tư & Chấm điểm AI
        </h3>
        <div className="space-y-2 text-sm leading-relaxed text-gray-600">
          <p>
            Để chấm điểm và sửa lỗi phát âm phần thi <strong>Speaking</strong>, ứng dụng sẽ ghi âm giọng nói của bạn và gửi dữ liệu âm thanh này sang dịch vụ trí tuệ nhân tạo (AI) của bên thứ ba (OpenAI Whisper & GPT).
          </p>
          <p>
            <strong>Thông tin cam kết bảo mật:</strong>
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Dữ liệu âm thanh của bạn được truyền tải và lưu trữ an toàn bằng giao thức mã hóa.</li>
            <li>Dữ liệu chỉ dùng để phân tích và tính toán điểm số bài làm của bạn.</li>
            <li>Không sử dụng giọng nói của bạn để huấn luyện mô hình AI hoặc chia sẻ cho mục đích thương mại khác.</li>
          </ul>
        </div>
        <div className="flex flex-col gap-2 pt-2">
          <button
            onClick={onAccept}
            className="btn-yellow min-h-11 w-full"
          >
            Đồng ý và tiếp tục
          </button>
          <button
            onClick={onDecline}
            className="w-full py-3 rounded-xl font-bold text-sm border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
          >
            Từ chối
          </button>
        </div>
      </div>
    </div>
  );
}
