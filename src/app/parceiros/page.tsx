import { listarContas, listarLancamentos, listarParceiros } from "@/lib/financeiro";
import { brl } from "@/lib/formato";
import { BotaoExcluirParceiro, FormParceiro, FormSaldo } from "@/components/Cadastros";

export const dynamic = "force-dynamic";

export default async function Parceiros() {
  const [parceiros, contas, comissoes] = await Promise.all([
    listarParceiros(),
    listarContas(),
    listarLancamentos({ categoria: "Comissões de parceiros", status: "previsto" }),
  ]);
  const devido = new Map<string, number>();
  for (const c of comissoes) if (c.parceiroId) devido.set(c.parceiroId, (devido.get(c.parceiroId) ?? 0) + c.valor);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-xl font-semibold">Parceiros, clientes e fornecedores</h1>
        <p className="text-sm text-stone-500">Parceiro com % de comissão: toda entrada ligada a ele gera automaticamente a comissão a pagar.</p>
        <FormParceiro />
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs text-stone-500">
              <tr><th className="p-2">Nome</th><th className="p-2">Tipo</th><th className="p-2">Comissão</th><th className="p-2">Contato</th><th className="p-2 text-right">Comissão a pagar</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {parceiros.map((p) => (
                <tr key={p.id}>
                  <td className="p-2">{p.nome}</td><td className="p-2 text-stone-600">{p.tipo}</td>
                  <td className="p-2">{p.comissaoPct ? `${p.comissaoPct}%` : "—"}</td>
                  <td className="p-2 text-stone-600">{p.contato ?? ""}</td>
                  <td className="p-2 text-right tabular-nums">{devido.get(p.id) ? brl(devido.get(p.id)!) : "—"}</td>
                  <td className="p-2 text-right"><BotaoExcluirParceiro id={p.id} /></td>
                </tr>
              ))}
              {!parceiros.length && <tr><td colSpan={6} className="p-6 text-center text-stone-500">Nenhum cadastro ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Contas</h2>
        {contas.map((c) => (
          <div key={c.id} className="card flex flex-wrap items-end justify-between gap-3">
            <div><div className="font-medium">{c.nome}</div><div className="text-xs text-stone-500">Saldo antes do primeiro lançamento: {brl(c.saldoInicial)}</div></div>
            <FormSaldo contaId={c.id} saldo={(c.saldoInicial / 100).toFixed(2).replace(".", ",")} />
          </div>
        ))}
      </section>
    </div>
  );
}
