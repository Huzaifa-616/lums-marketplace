import type { BusinessStatus } from '../../types/marketplace';

interface StatusBadgeProps {
  status: BusinessStatus;
  size?: 'sm' | 'md';
  className?: string;
}

const STATUS_META: Record<
  BusinessStatus,
  {
    label: string;
    dotClass: string;
    pillClass: string;
    pulse: boolean;
  }
> = {
  open: {
    label: 'Open',
    dotClass: 'bg-emerald-400',
    pillClass: 'border-emerald-500/30 bg-[#09090B]/85 text-emerald-300',
    pulse: true,
  },
  preorder: {
    label: 'Pre-Order',
    dotClass: 'bg-amber-400',
    pillClass: 'border-amber-500/30 bg-[#09090B]/85 text-amber-300',
    pulse: false,
  },
  paused: {
    label: 'Paused',
    dotClass: 'bg-zinc-500',
    pillClass: 'border-zinc-700/80 bg-[#09090B]/85 text-zinc-400',
    pulse: false,
  },
};

export function StatusBadge({ status, size = 'sm', className = '' }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const sizeClass =
    size === 'sm' ? 'px-2 py-0.5 text-[11px] gap-1.5' : 'px-2.5 py-1 text-xs gap-2';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-mono font-medium tracking-tight backdrop-blur-md ${meta.pillClass} ${sizeClass} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {meta.pulse && (
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${meta.dotClass}`} />
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

interface StatusSegmentedSwitchProps {
  value: BusinessStatus;
  onChange: (status: BusinessStatus) => void;
  disabled?: boolean;
}

const SWITCH_OPTIONS: { value: BusinessStatus; label: string; activeClass: string; dot: string }[] =
  [
    {
      value: 'open',
      label: 'Open',
      activeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      dot: 'bg-emerald-400',
    },
    {
      value: 'preorder',
      label: 'Pre-Order',
      activeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      dot: 'bg-amber-400',
    },
    {
      value: 'paused',
      label: 'Paused',
      activeClass: 'bg-zinc-800 text-zinc-200 border-zinc-600',
      dot: 'bg-zinc-400',
    },
  ];

export function StatusSegmentedSwitch({
  value,
  onChange,
  disabled = false,
}: StatusSegmentedSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Business availability status"
      className="inline-grid grid-cols-3 gap-1 rounded-xl border border-[#222228] bg-[#09090B] p-1 w-full sm:w-auto"
    >
      {SWITCH_OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
              active
                ? opt.activeClass
                : 'border-transparent text-zinc-400 hover:bg-[#18181C] hover:text-zinc-200'
            } disabled:opacity-50`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${active ? opt.dot : 'bg-zinc-600'}`} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
