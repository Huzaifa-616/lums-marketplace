import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#222228] bg-[#111114]/60 px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#222228] bg-[#18181C] text-zinc-400">
        {icon ?? <SearchX className="h-5 w-5" />}
      </div>
      <h3 className="text-base font-semibold text-[#F4F4F5]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#A1A1AA]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
