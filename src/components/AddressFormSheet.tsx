import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import type { ConsumerAddress } from '../types/kube';
import { OrderService } from '../services/orderService';
import {
  DEFAULT_PURWOKERTO,
  LeafletMapPicker,
  type LatLngPoint,
  reverseGeocodeNominatim,
} from './LeafletMapPicker';
import { useToast } from './ToastProvider';

interface AddressFormSheetProps {
  existingAddress?: ConsumerAddress | null;
  isFirstAddress?: boolean;
  onClose: () => void;
  onSaved: (saved: Record<string, unknown>) => void;
}

export function AddressFormSheet({
  existingAddress,
  isFirstAddress = false,
  onClose,
  onSaved,
}: AddressFormSheetProps) {
  const isEditMode = Boolean(existingAddress);
  const { showToast } = useToast();

  const [label, setLabel] = useState(
    existingAddress
      ? (existingAddress.raw_label || existingAddress.label || '')
          .replace(' (Alamat Utama)', '')
          .replace(' (Alamat Profil)', '')
          .trim()
      : '',
  );
  const [address, setAddress] = useState(existingAddress?.address?.trim() ?? '');

  const initHasCoords =
    existingAddress?.latitude != null && existingAddress?.longitude != null;

  const [selectedPoint, setSelectedPoint] = useState<LatLngPoint>(
    initHasCoords
      ? {
          lat: Number(existingAddress!.latitude),
          lng: Number(existingAddress!.longitude),
        }
      : DEFAULT_PURWOKERTO,
  );
  const [hasPinCoordinate, setHasPinCoordinate] = useState<boolean>(initHasCoords);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handlePointChange = async (pt: LatLngPoint) => {
    setSelectedPoint(pt);
    setHasPinCoordinate(true);
    setIsReverseGeocoding(true);
    const resolved = await reverseGeocodeNominatim(pt);
    setAddress((prev) => (resolved || prev));
    setIsReverseGeocoding(false);
  };

  const handleSave = async () => {
    const cleanLabel = label.trim();
    const cleanAddress = address.trim();

    if (!cleanLabel || !cleanAddress) {
      showToast('Nama outlet/label lokasi dan alamat lengkap wajib diisi', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const lat = hasPinCoordinate ? selectedPoint.lat : null;
      const lng = hasPinCoordinate ? selectedPoint.lng : null;

      let savedResult: Record<string, unknown>;
      if (isEditMode && existingAddress) {
        savedResult = await OrderService.updateConsumerAddress({
          addressId: existingAddress.id,
          label: cleanLabel,
          address: cleanAddress,
          latitude: lat,
          longitude: lng,
          isPrimaryProfile: existingAddress.is_primary,
        });
      } else {
        savedResult = await OrderService.addConsumerAddress({
          label: cleanLabel,
          address: cleanAddress,
          latitude: lat,
          longitude: lng,
          setAsPrimaryProfile: true,
        });
      }

      onSaved(savedResult);
    } catch (e) {
      showToast(`Gagal menyimpan alamat: ${e instanceof Error ? e.message : String(e)}`, 'error');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 md:p-4">
      <div className="w-full max-w-lg bg-white rounded-t-[22px] md:rounded-[22px] max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="pt-3 pb-2 flex items-center justify-center relative">
          <div className="w-10 h-1 rounded-full bg-[#D9D9D9]" />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-3 p-1.5 text-black/50 hover:text-black rounded-full"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-6 pt-1 space-y-3.5">
          <div>
            <h2 className="font-inter text-base font-bold text-black">
              {isEditMode
                ? 'Ubah Alamat Pengiriman'
                : isFirstAddress
                  ? 'Atur Alamat Utama Pengiriman'
                  : 'Tambah Alamat Baru (Otomatis Utama)'}
            </h2>
            <p className="text-[11px] text-black/50 mt-0.5">
              {isEditMode
                ? 'Geser titik peta atau perbarui detail alamat outlet.'
                : 'Alamat baru akan otomatis menjadi alamat utama untuk Order dan Profil.'}
            </p>
          </div>

          <LeafletMapPicker
            point={selectedPoint}
            hasPin={hasPinCoordinate}
            heightClassName="h-[200px]"
            onChangePoint={handlePointChange}
          />
          <p className="text-[10px] text-black/50">
            Tips: Ketuk pada peta untuk memindahkan pin atau tekan &quot;Titik Sekarang&quot;.
          </p>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Nama Outlet / Label Lokasi
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Misal: Kopi Kenangan Senja / Outlet Utama"
              className="w-full bg-[#F8FAFC] border border-[#D9D9D9] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-black/70">
                Alamat Lengkap
              </label>
              {isReverseGeocoding && (
                <span className="text-[10px] text-[#0EA5E9] font-semibold">
                  Mengambil nama jalan...
                </span>
              )}
            </div>
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Nama jalan, nomor rumah/toko, kelurahan, kecamatan, dan patokan..."
              className="w-full bg-[#F8FAFC] border border-[#D9D9D9] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="w-full h-12 rounded-xl bg-[#0EA5E9] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#0284C7] transition-colors disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isEditMode ? (
              'Simpan Perubahan Alamat'
            ) : (
              'Simpan & Jadikan Alamat Utama'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
