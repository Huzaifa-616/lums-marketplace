import { Database, RotateCcw, ShieldCheck } from 'lucide-react';
import { dataService } from '../../lib/dataService';
import { useToast } from '../../context/ToastContext';

interface FooterProps {
  onDemoReset?: () => void;
}

export function Footer({ onDemoReset }: FooterProps) {
  const isDemo = dataService.isDemoMode();
  const { showToast } = useToast();

  const handleReset = () => {
    dataService.resetDemoData();
    showToast('Demo listings restored to default LUMS seed data.', 'info');
    if (onDemoReset) {
      onDemoReset();
    } else {
      window.location.reload();
    }
  };

  return (
    <footer className="mt-16 border-t border-[#1D1D23] bg-[#09090B]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F4F5]">
            <span>
              LUMS<span className="text-emerald-400">.market</span>
            </span>
            <span className="text-zinc-700">·</span>
            <span className="inline-flex items-center gap-1 text-xs font-normal text-zinc-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Verified `@lums.edu.pk` student sellers
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            Zero checkout fees · Zero middlemen · Direct WhatsApp & Instagram discovery for campus.
          </p>
        </div>

        {isDemo && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] text-amber-300">
              <Database className="h-3 w-3" />
              Demo Mode (Local Storage)
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-full border border-[#222228] bg-[#111114] px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition-colors hover:border-[#34343D] hover:text-zinc-200"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Seed Data
            </button>
          </div>
        )}
      </div>
    </footer>
  );
}
