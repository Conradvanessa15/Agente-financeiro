"use client";
import { useTransition } from "react";
import { excluirLancamentoAction, marcarPagoAction, reabrirAction } from "@/app/actions";

export function AcoesLancamento({ id, status, serie }: { id: string; status: string; serie: string | null }) {
  const [pend, start] = useTransition();
  return (
    <div className={`flex justify-end gap-1 ${pend ? "opacity-50" : ""}`}>
      {status === "previsto" ? (
        <button className="btn-ghost" onClick={() => start(() => marcarPagoAction(id))}>Marcar pago</button>
      ) : (
        <button className="btn-ghost" onClick={() => start(() => reabrirAction(id))}>Reabrir</button>
      )}
      <button className="btn-ghost text-rose-700" onClick={() => {
        if (!window.confirm("Excluir este lançamento?")) return;
        const todos = serie ? window.confirm("Excluir também as próximas repetições em aberto? (OK = sim, Cancelar = só esta)") : false;
        start(() => excluirLancamentoAction(id, todos));
      }}>Excluir</button>
    </div>
  );
}
