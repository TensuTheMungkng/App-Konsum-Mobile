import React, { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { ProfileService } from '../../services/profileService';
import { useToast } from '../../components/ToastProvider';
import type { DeliveryAddressData } from './ProfileScreen';

interface DeliveryAddressScreenProps {
  initialData: DeliveryAddressData;
  onBack: () => void;
  onSaved: () => void;
}

export function DeliveryAddressScreen({
  initialData,
  onBack,
  onSaved,
}: DeliveryAddressScreenProps) {
  const { showToast } = useToast();
  const [address, setAddress] = useState(initialData.initialAddress);
  const [latText, setLatText] = useState(
    initialData.initialLat != null ? String(initialData.initialLat) : '',
  );
  const [lngText, setLngText] = useState(
    initialData.initialLng != null ? String(initialData.initialLng) : '',
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAddress = address.trim();
    if (!cleanAddress) {
      showToast('Alamat lengkap pengiriman wajib diisi.', 'error');
      return;
    }

    const parsedLat = latText.trim() ? Number.parseFloat(latText.trim()) : null;
    const parsedLng = lngText.trim() ? Number.parseFloat(lngText.trim()) : null;
    const lat = parsedLat != null && !Number.isNaN(parsedLat) ? parsedLat : null;
    const lng = parsedLng != null && !Number.isNaN(parsedLng) ? parsedLng : null;

    setIsSaving(true);
    try {
      await ProfileService.updateDeliveryAddress({
        address: cleanAddress,
        latitude: lat,
        longitude: lng,
      });
      showToast('Alamat pengiriman berhasil disimpan!', 'success');
      onSaved();
    } catch (err) {
      showToast(
        `Gagal menyimpan alamat: ${err instanceof Error ? err.message : String(err)}`,
        'error',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#F8FAFC] px-4 h-14 flex items-center gap-1">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 text-black hover:bg-slate-200/60 rounded-full transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>
        <h1 className="text-lg font-bold text-black">Alamat Pengiriman</h1>
      </header>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="flex-1 w-full max-w-3xl mx-auto p-5 space-y-6"
      >
        <div className="p-5 rounded-2xl bg-white border border-[#D9D9D9] space-y-4">
          <div>
            <label className="block text-xs font-bold text-black mb-2">
              Alamat Lengkap Outlet
            </label>
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Contoh: Jl. Raya Watumas No. 12, Purwokerto Utara (Sebelah Indomaret)"
              className="w-full p-3.5 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <div className="text-xs font-bold text-black">
              Titik Koordinat Google Maps (Opsional)
            </div>
            <p className="mt-1 text-[11px] text-black/50">
              Salin koordinat dari Google Maps agar kurir lebih akurat menuju lokasi.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-black/60 mb-1">
                  Latitude
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={latText}
                  onChange={(e) => setLatText(e.target.value)}
                  placeholder="-7.412345"
                  className="w-full px-3 py-2.5 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-black/60 mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lngText}
                  onChange={(e) => setLngText(e.target.value)}
                  placeholder="109.234567"
                  className="w-full px-3 py-2.5 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full h-12 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-sm font-bold flex items-center justify-center transition-colors disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            'Simpan Alamat'
          )}
        </button>
      </form>
    </div>
  );
}
