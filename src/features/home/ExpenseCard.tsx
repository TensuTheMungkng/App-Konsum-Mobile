import { CreditCard } from 'lucide-react';
import { formatRupiah } from '../../lib/formatters';

interface ExpenseCardProps {
  totalAmount: number;
  totalQty: number;
  onDetailTap: () => void;
}

export function ExpenseCard({
  totalAmount = 0,
  totalQty = 0,
  onDetailTap,
}: ExpenseCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#D9D9D9] p-4">
      <div className="flex items-center gap-2">
        <CreditCard className="w-5 h-5 text-[#0EA5E9] shrink-0" />
        <span className="text-[13px] font-medium text-black/70">
          Pengeluaran Bulan Ini
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-inter text-[26px] font-extrabold text-black leading-tight truncate">
            Rp. {formatRupiah(totalAmount)}
          </div>
          <p className="mt-1 text-xs">
            <span className="font-bold text-black/70">Total : </span>
            <span className="text-black/50">{totalQty} Sak Es Kristal</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onDetailTap}
          className="px-3 py-2 rounded-[10px] border border-[#0EA5E9] text-xs font-bold text-[#0EA5E9] hover:bg-[#E0F2FE]/50 transition-colors shrink-0 whitespace-nowrap"
        >
          Detail Riwayat
        </button>
      </div>
    </div>
  );
}
