import type { ReactNode } from "react";

export const small = "min-h-11 rounded border border-walnut/40 px-4 font-semibold hover:bg-cream";
export const field = "min-h-11 rounded border border-walnut/30 bg-white px-2";

type Props = { rows?: unknown[]; message: string; reload: () => unknown; children: ReactNode };

export function Panel({ rows, message, reload, children }: Props) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p role="status" className="font-semibold">{message}</p>
        <button type="button" onClick={reload} className={small}>Обновить</button>
      </div>
      {!rows && <p>Загрузка…</p>}
      {rows?.length === 0 && <p className="mt-4 text-muted">Пока ничего нет.</p>}
      {children}
    </div>
  );
}
