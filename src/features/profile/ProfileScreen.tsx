import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Coffee,
  User,
  MapPin,
  ChevronRight,
  LogOut,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { AuthService } from '../../services/authService';
import { ProfileService } from '../../services/profileService';
import { useToast } from '../../components/ToastProvider';

export interface EditProfileData {
  initialCafeName: string;
  initialName: string;
  initialPhone: string;
  email: string;
}

export interface DeliveryAddressData {
  initialAddress: string;
  initialLat?: number | null;
  initialLng?: number | null;
}

interface ProfileScreenProps {
  onBack: () => void;
  onEditProfile: (data: EditProfileData) => void;
  onEditAddress: (data: DeliveryAddressData) => void;
  onLoggedOut: () => void;
}

export function ProfileScreen({
  onBack,
  onEditProfile,
  onEditAddress,
  onLoggedOut,
}: ProfileScreenProps) {
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [cafeName, setCafeName] = useState('Nama Outlet Belum Diatur');
  const [fullName, setFullName] = useState('Mitra Kube');
  const [phone, setPhone] = useState('-');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [mitraCode, setMitraCode] = useState('ID #Mitra');

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await ProfileService.getMitraProfile();
      const u = data.user;
      const c = data.consumer;

      setFullName(u.name || 'Mitra Kube');
      setEmail(u.email || '');
      setPhone(u.phone && u.phone.trim() ? u.phone : 'No. HP belum diisi');
      setCafeName(
        c.cafe_name && c.cafe_name.trim()
          ? c.cafe_name
          : 'Nama Kafe Belum Diatur',
      );
      setAddress(c.address || '');
      setLatitude(c.latitude != null ? Number(c.latitude) : null);
      setLongitude(c.longitude != null ? Number(c.longitude) : null);
      setMitraCode(c.id != null ? `ID #Mitra - ${c.id}` : 'ID #Mitra');
    } catch (e) {
      showToast(
        `Gagal memuat profil: ${e instanceof Error ? e.message : String(e)}`,
        'error',
      );
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleLogout = async () => {
    await AuthService.logout();
    onLoggedOut();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#F8FAFC] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            className="p-2 -ml-2 text-black hover:bg-slate-200/60 rounded-full transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-[18px] h-[18px]" />
          </button>
          <h1 className="text-lg font-bold text-black">Profile Pengguna</h1>
        </div>
        <button
          type="button"
          onClick={() => void loadProfile()}
          className="p-2 text-[#0EA5E9] hover:bg-slate-200/60 rounded-full transition-colors"
          aria-label="Muat ulang profil"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      <div className="flex-1 w-full max-w-3xl mx-auto px-5 pt-2 pb-10">
        {isLoading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-7 h-7 text-[#0EA5E9] animate-spin" />
          </div>
        ) : (
          <div className="space-y-8">
            <div>
              <p className="text-[13px] text-black/50">
                Kelola Data Pengguna &amp; Pengaturan
              </p>

              {/* 1. Kartu Profil Pengguna */}
              <div className="mt-5 p-4 rounded-2xl bg-white border border-[#D9D9D9] shadow-xs flex items-center gap-4">
                <div className="w-14 h-14 rounded-full border-2 border-[#0EA5E9] flex items-center justify-center text-[#0EA5E9] shrink-0">
                  <Coffee className="w-7 h-7" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-black truncate">
                    {cafeName}
                  </div>
                  <div className="mt-1 text-[11px] text-black/70 truncate">
                    {fullName} - {phone}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-[#E0F2FE] border border-[#0EA5E9]/30 text-[10px] font-bold text-[#0EA5E9]">
                      Mitra Aktif
                    </span>
                    <span className="text-[11px] font-bold text-black/50">
                      {mitraCode}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Pengaturan Akun & Alamat */}
            <div>
              <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px] mb-3">
                PENGATURAN AKUN &amp; ALAMAT
              </h2>

              <div className="rounded-2xl bg-white border border-[#D9D9D9] overflow-hidden divide-y divide-[#D9D9D9]">
                <button
                  type="button"
                  onClick={() =>
                    onEditProfile({
                      initialCafeName:
                        cafeName === 'Nama Kafe Belum Diatur' ? '' : cafeName,
                      initialName: fullName,
                      initialPhone: phone === 'No. HP belum diisi' ? '' : phone,
                      email,
                    })
                  }
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="p-2.5 rounded-xl bg-[#E0F2FE] text-[#0EA5E9] shrink-0">
                    <User className="w-[22px] h-[22px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold text-black">
                      Edit Profil &amp; Kontak
                    </div>
                    <div className="mt-0.5 text-[11px] text-black/50">
                      Ubah nama kafe, penanggung jawab &amp; No HP
                    </div>
                  </div>
                  <ChevronRight className="w-6 h-6 text-[#0EA5E9] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onEditAddress({
                      initialAddress: address,
                      initialLat: latitude,
                      initialLng: longitude,
                    })
                  }
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="p-2.5 rounded-xl bg-[#E0F2FE] text-[#0EA5E9] shrink-0">
                    <MapPin className="w-[22px] h-[22px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold text-black">
                      Alamat Pengiriman
                    </div>
                    <div className="mt-0.5 text-[11px] text-black/50 line-clamp-2">
                      {address ||
                        'Belum diatur — kelola alamat & titik lokasi outlet'}
                    </div>
                  </div>
                  <ChevronRight className="w-6 h-6 text-[#0EA5E9] shrink-0" />
                </button>
              </div>
            </div>

            {/* 3. Tombol Keluar Akun */}
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full h-[52px] rounded-xl bg-[#F1F5F9] border border-[#D9D9D9] hover:bg-red-50 hover:border-red-200 flex items-center justify-center gap-2 text-[13px] font-bold text-[#DC2626] transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Keluar Akun</span>
              </button>

              <p className="text-center text-[11px] text-black/50">
                Versi Aplikasi Kube v4.20
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
