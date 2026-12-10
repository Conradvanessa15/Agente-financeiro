import { brl } from "@/lib/formato";

export function Kpi({ titulo, valor, sub, tom }: { titulo: string; valor: number; sub?: string; tom?: "pos" | "neg" | "auto" }) {
  const cor = tom === "pos" ? "text-emerald-700" : tom === "neg" ? "text-rose-700" : tom === "auto" ? (valor < 0 ? "text-rose-700" : "text-stone-900") : "text-stone-900";
  return (
    <div className="card">
      <div className="text-xs font-medium text-stone-500">{titulo}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${cor}`}>{brl(valor)}</div>
      {sub && <div className="mt-1 text-xs text-stone-500">{sub}</div>}
    </div>
  );
}

export function Barras({ itens }: { itens: { rotulo: string; valor: number }[] }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  if (!itens.length) return <p className="text-sm text-stone-500">Sem dados.</p>;
  return (
    <ul className="space-y-2">
      {itens.map((i) => (
        <li key={i.rotulo} className="text-sm">
          <div className="flex justify-between gap-2">
            <span className="truncate text-stone-700">{i.rotulo}</span>
            <span className="tabular-nums text-stone-900">{brl(i.valor)}</span>
          </div>
          <div className="mt-1 h-1.5 rounded bg-stone-100">
            <div className="h-1.5 rounded bg-stone-700" style={{ width: `${(i.valor / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Selo({ status, atrasado }: { status: string; atrasado?: boolean }) {
  const [txt, cls] = atrasado
    ? ["Atrasado", "bg-rose-50 text-rose-700 ring-rose-200"]
    : status === "pago"
      ? ["Pago", "bg-emerald-50 text-emerald-700 ring-emerald-200"]
      : ["Previsto", "bg-amber-50 text-amber-700 ring-amber-200"];
  return <span className={`rounded-full px-2 py-0.5 text-xs ring-1 ${cls}`}>{txt}</span>;
}
