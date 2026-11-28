interface WelcomeScreenProps {
  onRegister: () => void;
  onLogin: () => void;
}

export function WelcomeScreen({ onRegister, onLogin }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-[#0EA5E9] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-8">
        <img
          src="/assets/images/logo-icon.png"
          alt="Logo Kube"
          className="h-20 w-20 object-contain"
        />
      </div>

      <div className="w-full max-w-2xl mx-auto bg-white rounded-t-[32px] md:rounded-[32px] md:mb-10 px-6 py-10 shadow-xl">
        <div className="max-w-md mx-auto text-center">
          <h1 className="font-inter text-[26px] font-bold text-black">
            Selamat Datang!
          </h1>
          <p className="mt-3 text-[13px] text-black/50 leading-relaxed">
            Solusi praktis pasokan es batu untuk harian maupun acara besar Anda.
            Masuk atau buat akun sekarang untuk mulai memesan.
          </p>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={onRegister}
              className="w-full h-12 rounded-xl bg-[#0EA5E9] text-white text-sm font-bold hover:bg-[#0284C7] transition-colors"
            >
              Buat Akun
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="w-full h-12 rounded-xl border border-[#D9D9D9] bg-white text-black text-sm font-bold hover:bg-slate-50 transition-colors"
            >
              Masuk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
