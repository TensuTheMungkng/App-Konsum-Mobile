import React, { useState } from 'react';
import {
  ArrowLeft,
  Store,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ProfileService } from '../../services/profileService';
import { useToast } from '../../components/ToastProvider';
import type { EditProfileData } from './ProfileScreen';

interface EditProfileScreenProps {
  initialData: EditProfileData;
  onBack: () => void;
  onSaved: () => void;
}

export function EditProfileScreen({
  initialData,
  onBack,
  onSaved,
}: EditProfileScreenProps) {
  const { showToast } = useToast();
  const [cafeName, setCafeName] = useState(initialData.initialCafeName);
  const [name, setName] = useState(initialData.initialName);
  const [phone, setPhone] = useState(initialData.initialPhone);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [obscureNew, setObscureNew] = useState(true);
  const [obscureConfirm, setObscureConfirm] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCafe = cafeName.trim();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanCafe || !cleanName || !cleanPhone) {
      showToast(
        'Nama Kafe, Nama Penanggung Jawab, dan No. HP wajib diisi.',
        'error',
      );
      return;
    }

    const wantsPasswordChange =
      newPassword.length > 0 || confirmPassword.length > 0;

    if (wantsPasswordChange) {
      if (newPassword.length < 6) {
        showToast('Password baru minimal 6 karakter.', 'error');
        return;
      }
      if (newPassword !== confirmPassword) {
        showToast('Konfirmasi password baru tidak cocok.', 'error');
        return;
      }
    }

    setIsSaving(true);
    try {
      await ProfileService.updateProfileAndContact({
        name: cleanName,
        phone: cleanPhone,
        cafeName: cleanCafe,
      });

      if (wantsPasswordChange) {
        const { error: authErr } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (authErr) {
          showToast(
            `Profil tersimpan, namun gagal ubah password: ${authErr.message}`,
            'error',
          );
          setIsSaving(false);
          return;
        }
      }

      showToast(
        wantsPasswordChange
          ? 'Profil, kontak & password baru berhasil disimpan!'
          : 'Profil & kontak berhasil diperbarui!',
        'success',
      );
      onSaved();
    } catch (err) {
      showToast(
        `Gagal menyimpan perubahan: ${err instanceof Error ? err.message : String(err)}`,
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
        <h1 className="text-lg font-bold text-black">Edit Profil &amp; Keamanan</h1>
      </header>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="flex-1 w-full max-w-3xl mx-auto p-5 space-y-6"
      >
        <div>
          <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px] mb-2.5">
            INFORMASI OUTLET &amp; KONTAK
          </h2>
          <div className="p-5 rounded-2xl bg-white border border-[#D9D9D9] space-y-4">
            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Nama Kafe / Outlet
              </label>
              <div className="relative">
                <Store className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={cafeName}
                  onChange={(e) => setCafeName(e.target.value)}
                  placeholder="Contoh: Kopi Senja - Watumas"
                  className="w-full pl-11 pr-3.5 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Nama Penanggung Jawab
              </label>
              <div className="relative">
                <User className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="w-full pl-11 pr-3.5 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Nomor WhatsApp / HP
              </label>
              <div className="relative">
                <Phone className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full pl-11 pr-3.5 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Email Akun
              </label>
              <div className="w-full px-3.5 py-3 rounded-xl bg-[#F1F5F9] border border-[#D9D9D9] flex items-center gap-3">
                <Mail className="w-5 h-5 text-black/50 shrink-0" />
                <span className="text-[13px] text-black/50 truncate">
                  {initialData.email}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px] mb-2.5">
            KEAMANAN AKUN (UBAH PASSWORD)
          </h2>
          <div className="p-5 rounded-2xl bg-white border border-[#D9D9D9] space-y-4">
            <p className="text-[11px] text-black/50 leading-relaxed">
              Kosongkan kolom di bawah jika tidak ingin mengubah password akun.
            </p>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Password Baru
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={obscureNew ? 'password' : 'text'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-11 pr-11 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setObscureNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black/50"
                >
                  {obscureNew ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={obscureConfirm ? 'password' : 'text'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full pl-11 pr-11 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setObscureConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black/50"
                >
                  {obscureConfirm ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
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
            'Simpan Perubahan'
          )}
        </button>
      </form>
    </div>
  );
}
