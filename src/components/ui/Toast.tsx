import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useToasts } from '@/stores/toastStore';

const icons = { info: Info, success: CheckCircle2, error: XCircle };
const colors = { info: 'text-info', success: 'text-accent', error: 'text-danger-text' };

export function ToastHost() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col gap-2 desk:bottom-4">
      {toasts.map((t) => {
        const Icon = icons[t.kind];
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2 rounded-control bg-raise px-4 py-3 text-sm shadow-card [animation:toast-in_.2s_ease]"
          >
            <Icon size={18} className={colors[t.kind]} />
            {t.message}
          </div>
        );
      })}
    </div>
  );
}
