import { useEffect } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinish();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-between px-6 py-8">
      <div />

      <div className="w-full max-w-sm flex flex-col items-center">
        <div className="flex items-center justify-center gap-3">
          <img
            src="/assets/images/logo-icon.png"
            alt="Logo Kube"
            className="h-12 w-12 object-contain"
          />
          <span className="font-inter text-4xl font-extrabold text-black tracking-tight">
            Kube
          </span>
        </div>

        <p className="mt-3 text-sm text-black/50 text-center">
          Es batu untuk setiap kebutuhan.
        </p>

        <div className="w-full px-6 mt-12">
          <div className="w-full h-1.5 bg-[#D9D9D9] rounded-full overflow-hidden">
            <div className="h-full bg-[#0EA5E9] rounded-full animate-[pulse_1.2s_ease-in-out_infinite] w-2/3" />
          </div>
          <p className="mt-3 text-xs text-black/50 text-center">Loading...</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="text-xs text-black/50">Connecting to services</span>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D1FAE5]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          <span className="text-[11px] font-bold text-[#059669]">
            Secure connection
          </span>
        </div>
      </div>
    </div>
  );
}
