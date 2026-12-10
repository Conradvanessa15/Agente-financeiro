"use client";
import { useActionState, useState } from "react";
import { criarLancamentoAction } from "@/app/actions";
import { CATEGORIAS_ENTRADA, CATEGORIAS_SAIDA } from "@/lib/categorias";
import type { Parceiro } from "@/lib/financeiro";

export function FormLancamento({ parceiros, hoje }: { parceiros: Parceiro[]; hoje: string }) {
  const [estado, acao, enviando] = useActionState(criarLancamentoAction, null);
  const [tipo, setTipo] = useState<"entrada" | "saida">("saida");
  const [rec, setRec] = useState("unica");
  const cats = tipo === "entrada" ? CATEGORIAS_ENTRADA : CATEGORIAS_SAIDA;
  return (
    <form action={acao} className="card grid grid-cols-2 gap-3 md:grid-cols-6">
      <div className="col-span-2 flex gap-1 md:col-span-6">
        {(["saida", "entrada"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTipo(t)}
            className={`rounded-md px-3 py-1.5 text-sm ${tipo === t ? (t === "entrada" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white") : "bg-stone-100 text-stone-600"}`}>
            {t === "entrada" ? "Entrada" : "Saída"}
          </button>
        ))}
        <input type="hidden" name="tipo" value={tipo} />
      </div>
      <div className="col-span-2">
        <label className="label">Descrição</label>
        <input name="descricao" required className="input" placeholder={tipo === "entrada" ? "Ex.: Projeto site cliente X" : "Ex.: Assinatura Canva"} />
      </div>
      <div>
        <label className="label">Valor (R$)</label>
        <input name="valor" required inputMode="decimal" className="input" placeholder="0,00" />
      </div>
      <div>
        <label className="label">Vencimento / data</label>
        <input name="vencimento" type="date" defaultValue={hoje} className="input" />
      </div>
      <div className="col-span-2">
        <label className="label">Categoria</label>
        <select name="categoria" className="input" key={tipo}>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="col-span-2">
        <label className="label">Parceiro / cliente / fornecedor</label>
        <select name="parceiroId" className="input" defaultValue="">
          <option value="">—</option>
          {parceiros.map((p) => (
            <option key={p.id} value={p.id}>{p.nome}{p.comissaoPct ? ` (${p.comissaoPct}% comissão)` : ""}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Repetição</label>
        <select name="recorrencia" className="input" value={rec} onChange={(e) => setRec(e.target.value)}>
          <option value="unica">Única</option>
          <option value="mensal">Mensal</option>
          <option value="anual">Anual</option>
        </select>
      </div>
      <div>
        <label className="label">{rec === "unica" ? "—" : "Quantas vezes"}</label>
        <input name="meses" type="number" min={1} max={36} disabled={rec === "unica"} defaultValue={rec === "anual" ? 3 : 12} className="input" />
      </div>
      <div className="col-span-2 flex items-end gap-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="pago" /> Já foi pago/recebido</label>
      </div>
      <div className="col-span-2 md:col-span-6 flex items-center gap-3">
        <button className="btn" disabled={enviando}>{enviando ? "Salvando…" : "Lançar"}</button>
        {estado?.ok && <span className="text-sm text-emerald-700">{estado.ok}</span>}
        {estado?.erro && <span className="text-sm text-rose-700">{estado.erro}</span>}
      </div>
    </form>
  );
}
