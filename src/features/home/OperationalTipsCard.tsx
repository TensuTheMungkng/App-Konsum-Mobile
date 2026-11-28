import { Snowflake } from 'lucide-react';

export function OperationalTipsCard() {
  return (
    <div className="bg-white rounded-[20px] border border-[#D9D9D9] p-4 flex items-center gap-3">
      <div className="p-2.5 rounded-xl bg-[#E0F2FE] shrink-0">
        <Snowflake className="w-6 h-6 text-[#0EA5E9]" />
      </div>
      <p className="flex-1 text-xs leading-relaxed">
        <span className="font-bold text-black">Tips Operasional : </span>
        <span className="text-black/50">
          Cek level freezer sebelum jam sibuk. Estimasi pengiriman instan rata-rata 25 menit.
        </span>
      </p>
    </div>
  );
}
