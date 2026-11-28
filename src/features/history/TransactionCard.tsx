import {
  CalendarClock,
  Receipt,
  Clock,
  Zap,
  FileText,
} from 'lucide-react';

interface TransactionCardProps {
  orderCode: string;
  date: string;
  productSummary: string;
  deliveryDetail: string;
  price: string;
  paymentMethodName: string;
  orderStatus: string;
  paymentStatus: string;
  isScheduled: boolean;
  onDetailTap: () => void;
}

function getOrderStatusBadge(status: string) {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'delivered':
      return { label: 'Selesai', cls: 'bg-[#D1FAE5] text-[#059669]' };
    case 'on_delivery':
    case 'shipping':
    case 'delivering':
      return { label: 'Dikirim', cls: 'bg-[#E0F2FE] text-[#0284C7]' };
    case 'processing':
    case 'confirmed':
      return { label: 'Diproses', cls: 'bg-[#EDE9FE] text-[#7C3AED]' };
    case 'cancelled':
    case 'failed':
      return { label: 'Dibatalkan', cls: 'bg-[#FEE2E2] text-[#DC2626]' };
    default:
      return { label: 'Menunggu', cls: 'bg-[#FEF3C7] text-[#D97706]' };
  }
}

function getPaymentBadge(status: string) {
  switch (status.toLowerCase()) {
    case 'paid':
      return { label: 'Lunas', cls: 'bg-[#D1FAE5] text-[#059669]' };
    case 'waiting_verification':
      return { label: 'Verifikasi', cls: 'bg-[#E0F2FE] text-[#0284C7]' };
    case 'dp_paid':
      return { label: 'DP Lunas', cls: 'bg-[#E0F2FE] text-[#0284C7]' };
    case 'fail':
    case 'failed':
      return { label: 'Gagal', cls: 'bg-[#FEE2E2] text-[#DC2626]' };
    default:
      return { label: 'Belum Bayar', cls: 'bg-[#FEF3C7] text-[#D97706]' };
  }
}

export function TransactionCard({
  orderCode,
  date,
  productSummary,
  deliveryDetail,
  price,
  paymentMethodName,
  orderStatus,
  paymentStatus,
  isScheduled,
  onDetailTap,
}: TransactionCardProps) {
  const statusBadge = getOrderStatusBadge(orderStatus);
  const payBadge = getPaymentBadge(paymentStatus);

  return (
    <button
      type="button"
      onClick={onDetailTap}
      className="w-full text-left p-4 rounded-2xl bg-white border border-[#D9D9D9] hover:border-[#0EA5E9]/50 transition-colors"
    >
      {/* Top row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-black truncate">
            {orderCode}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${statusBadge.cls}`}
          >
            {statusBadge.label}
          </span>
        </div>
        <span className="text-[11px] text-black/50 shrink-0">{date}</span>
      </div>

      {/* Middle row */}
      <div className="mt-3 flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-[#E0F2FE] text-[#0EA5E9] shrink-0">
          {isScheduled ? (
            <CalendarClock className="w-6 h-6" />
          ) : (
            <Receipt className="w-6 h-6" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold text-black leading-snug">
            {productSummary}
          </div>
          <p className="mt-1 text-[11px] text-black/50 line-clamp-2">
            {deliveryDetail}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="font-inter text-[13px] font-bold text-black">
            Rp. {price}
          </div>
          <span
            className={`mt-1 inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold ${payBadge.cls}`}
          >
            {paymentMethodName} • {payBadge.label}
          </span>
        </div>
      </div>

      <div className="my-3 border-t border-[#D9D9D9]" />

      {/* Bottom row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-[11px] font-semibold text-black/70">
          {isScheduled ? (
            <Clock className="w-3.5 h-3.5 text-[#0EA5E9]" />
          ) : (
            <Zap className="w-3.5 h-3.5 text-[#0EA5E9]" />
          )}
          <span>{isScheduled ? 'Jadwal Harian' : 'Kirim Langsung'}</span>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-bold text-[#0EA5E9]">
          <FileText className="w-3.5 h-3.5" />
          <span>Lihat Nota</span>
        </div>
      </div>
    </button>
  );
}
