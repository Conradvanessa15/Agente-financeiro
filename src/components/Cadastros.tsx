"use client";
import { useActionState, useTransition } from "react";
import { criarParceiroAction, excluirParceiroAction, saldoInicialAction } from "@/app/actions";
import { TIPOS_PARCEIRO } from "@/lib/categorias";

export function FormParceiro() {
  const [estado, acao, enviando] = useActionState(criarParceiroAction, null);
  return (
    <form action={acao} className="card grid grid-cols-2 gap-3 md:grid-cols-5">
      <div className="col-span-2"><label className="label">Nome</label><input name="nome" required className="input" /></div>
      <div><label className="label">Tipo</label><select name="tipo" className="input">{TIPOS_PARCEIRO.map((t) => <option key={t}>{t}</option>)}</select></div>
      <div><label className="label">Comissão (%)</label><input name="comissaoPct" inputMode="decimal" className="input" placeholder="0" /></div>
      <div><label className="label">Contato</label><input name="contato" className="input" placeholder="WhatsApp / e-mail" /></div>
      <div className="col-span-2 md:col-span-5 flex items-center gap-3">
        <button className="btn" disabled={enviando}>Cadastrar</button>
        {estado?.ok && <span className="text-sm text-emerald-700">{estado.ok}</span>}
        {estado?.erro && <span className="text-sm text-rose-700">{estado.erro}</span>}
      </div>
    </form>
  );
}

export function BotaoExcluirParceiro({ id }: { id: string }) {
  const [pend, start] = useTransition();
  return (
    <button className="btn-ghost text-rose-700" disabled={pend}
      onClick={() => window.confirm("Excluir este cadastro? Os lançamentos ficam, sem o vínculo.") && start(() => excluirParceiroAction(id))}>
      Excluir
    </button>
  );
}

export function FormSaldo({ contaId, saldo }: { contaId: string; saldo: string }) {
  const [estado, acao, enviando] = useActionState(saldoInicialAction, null);
  return (
    <form action={acao} className="flex items-end gap-2">
      <input type="hidden" name="contaId" value={contaId} />
      <div><label className="label">Saldo inicial (R$)</label><input name="saldo" defaultValue={saldo} className="input" /></div>
      <button className="btn" disabled={enviando}>Salvar</button>
      {estado?.ok && <span className="text-sm text-emerald-700">{estado.ok}</span>}
      {estado?.erro && <span className="text-sm text-rose-700">{estado.erro}</span>}
    </form>
  );
}
