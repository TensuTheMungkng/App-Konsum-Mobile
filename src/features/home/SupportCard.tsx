import { Headphones } from 'lucide-react';

interface SupportCardProps {
  onChatTap: () => void;
}

export function SupportCard({ onChatTap }: SupportCardProps) {
  return (
    <div className="bg-white rounded-[20px] border border-[#D9D9D9] p-4 flex items-center gap-3">
      <div className="p-2.5 rounded-xl bg-[#E0F2FE] shrink-0">
        <Headphones className="w-6 h-6 text-[#0EA5E9]" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-bold text-black">
          Bantuan &amp; Komplain
        </div>
        <p className="mt-0.5 text-[11px] text-black/50">
          Ada kendala pengiriman? Hubungi admin
        </p>
      </div>

      <button
        type="button"
        onClick={onChatTap}
        className="px-2.5 py-2 rounded-[10px] border border-[#0EA5E9] text-[11px] font-bold text-[#0EA5E9] hover:bg-[#E0F2FE]/50 transition-colors shrink-0 whitespace-nowrap"
      >
        Chat Admin
      </button>
    </div>
  );
}
