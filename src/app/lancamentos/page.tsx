import Link from "next/link";
import { listarLancamentos, listarParceiros } from "@/lib/financeiro";
import { CATEGORIAS_ENTRADA, CATEGORIAS_SAIDA, type Tipo } from "@/lib/categorias";
import { brl, dataBR, hoje, somarDias, somarMeses } from "@/lib/formato";
import { FormLancamento } from "@/components/FormLancamento";
import { AcoesLancamento } from "@/components/AcoesLancamento";
import { Selo } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Lancamentos({ searchParams }: PageProps<"/lancamentos">) {
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const mes = s("mes") || hoje().slice(0, 7);
  const ini = `${mes}-01`;
  const [lancs, parceiros] = await Promise.all([
    listarLancamentos({
      de: ini,
      ate: somarDias(somarMeses(ini, 1), -1),
      tipo: (s("tipo") || undefined) as Tipo | undefined,
      status: (s("status") || undefined) as "previsto" | "pago" | "atrasado" | undefined,
      categoria: s("categoria") || undefined,
      busca: s("busca") || undefined,
    }),
    listarParceiros(),
  ]);
  const entradas = lancs.filter((l) => l.tipo === "entrada").reduce((a, l) => a + l.valor, 0);
  const saidas = lancs.filter((l) => l.tipo === "saida").reduce((a, l) => a + l.valor, 0);
  const nav = (m: string) => `/lancamentos?mes=${m}`;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Lançamentos</h1>
      <FormLancamento parceiros={parceiros} hoje={hoje()} />

      <form className="card flex flex-wrap items-end gap-2 text-sm">
        <div><label className="label">Mês</label><input type="month" name="mes" defaultValue={mes} className="input" /></div>
        <div><label className="label">Tipo</label>
          <select name="tipo" defaultValue={s("tipo")} className="input"><option value="">Todos</option><option value="entrada">Entradas</option><option value="saida">Saídas</option></select></div>
        <div><label className="label">Status</label>
          <select name="status" defaultValue={s("status")} className="input"><option value="">Todos</option><option value="previsto">Previsto</option><option value="pago">Pago</option><option value="atrasado">Atrasado</option></select></div>
        <div><label className="label">Categoria</label>
          <select name="categoria" defaultValue={s("categoria")} className="input"><option value="">Todas</option>
            {[...CATEGORIAS_ENTRADA, ...CATEGORIAS_SAIDA].map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label className="label">Busca</label><input name="busca" defaultValue={s("busca")} className="input" /></div>
        <button className="btn">Filtrar</button>
        <div className="ml-auto flex gap-1">
          <Link className="btn-ghost" href={nav(somarMeses(ini, -1).slice(0, 7))}>← mês anterior</Link>
          <Link className="btn-ghost" href={nav(somarMeses(ini, 1).slice(0, 7))}>próximo mês →</Link>
        </div>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs text-stone-500">
            <tr><th className="p-2">Data</th><th className="p-2">Descrição</th><th className="p-2">Categoria</th><th className="p-2">Parceiro</th><th className="p-2">Status</th><th className="p-2 text-right">Valor</th><th className="p-2" /></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {lancs.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap p-2">{dataBR(l.vencimento)}</td>
                <td className="p-2">{l.descricao}{l.recorrencia !== "unica" && <span className="ml-1 text-xs text-stone-400">↻ {l.recorrencia}</span>}{l.criadoPor === "agente" && <span className="ml-1 text-xs text-violet-500">· Clara</span>}</td>
                <td className="p-2 text-stone-600">{l.categoria}</td>
                <td className="p-2 text-stone-600">{l.parceiro ?? ""}</td>
                <td className="p-2"><Selo status={l.status} atrasado={l.atrasado} /></td>
                <td className={`whitespace-nowrap p-2 text-right tabular-nums ${l.tipo === "entrada" ? "text-emerald-700" : "text-rose-700"}`}>{l.tipo === "entrada" ? "+" : "−"}{brl(l.valor)}</td>
                <td className="p-2"><AcoesLancamento id={l.id} status={l.status} serie={l.serie} /></td>
              </tr>
            ))}
            {!lancs.length && <tr><td colSpan={7} className="p-6 text-center text-stone-500">Nenhum lançamento neste filtro.</td></tr>}
          </tbody>
          <tfoot className="bg-stone-50 text-sm">
            <tr><td colSpan={5} className="p-2 text-right text-stone-500">Entradas {brl(entradas)} · Saídas {brl(saidas)} · Saldo</td>
              <td className={`p-2 text-right font-semibold tabular-nums ${entradas - saidas < 0 ? "text-rose-700" : "text-emerald-700"}`}>{brl(entradas - saidas)}</td><td /></tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
