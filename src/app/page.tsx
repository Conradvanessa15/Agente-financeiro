import Link from "next/link";
import { resumo } from "@/lib/financeiro";
import { brl, dataBR, nomeMes } from "@/lib/formato";
import { Barras, Kpi, Selo } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Painel() {
  const r = await resumo();
  const maxHist = Math.max(1, ...r.historico.flatMap((h) => [h.entradas, h.saidas]));
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold">Painel de caixa</h1>
          <p className="text-sm text-stone-500">Hoje, {dataBR(r.hoje)} · mês {nomeMes(r.mes)}</p>
        </div>
        <Link href="/lancamentos" className="btn">+ Novo lançamento</Link>
      </div>

      {r.proximos30.saldoProjetado < 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          Atenção: o caixa projetado para os próximos 30 dias fica negativo ({brl(r.proximos30.saldoProjetado)}).
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi titulo="Caixa hoje" valor={r.caixaHoje} tom="auto" />
        <Kpi titulo="Projeção 30 dias" valor={r.proximos30.saldoProjetado} tom="auto"
          sub={`+${brl(r.proximos30.aReceber)} a receber · −${brl(r.proximos30.aPagar)} a pagar`} />
        <Kpi titulo="Entradas do mês" valor={r.mesEntradas.realizado + r.mesEntradas.previsto} tom="pos"
          sub={`${brl(r.mesEntradas.realizado)} recebido`} />
        <Kpi titulo="Saídas do mês" valor={r.mesSaidas.realizado + r.mesSaidas.previsto} tom="neg"
          sub={`${brl(r.mesSaidas.realizado)} pago`} />
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi titulo="Resultado do mês" valor={r.resultadoMes} tom="auto" />
        <Kpi titulo="Atrasado a receber" valor={r.atrasados.aReceber} />
        <Kpi titulo="Atrasado a pagar" valor={r.atrasados.aPagar} />
        <Kpi titulo="Comissões a pagar" valor={r.comissoesAPagar} />
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Fluxo de caixa (realizado, 6 meses)</h2>
          <div className="flex h-40 items-end gap-3">
            {r.historico.map((h) => (
              <div key={h.mes} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-32 w-full items-end justify-center gap-1">
                  <div title={`Entradas ${brl(h.entradas)}`} className="w-1/3 rounded-t bg-emerald-500" style={{ height: `${(h.entradas / maxHist) * 100}%` }} />
                  <div title={`Saídas ${brl(h.saidas)}`} className="w-1/3 rounded-t bg-rose-400" style={{ height: `${(h.saidas / maxHist) * 100}%` }} />
                </div>
                <span className="text-xs text-stone-500">{nomeMes(h.mes)}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-4 text-xs text-stone-500">
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-emerald-500" />Entradas</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-rose-400" />Saídas</span>
          </div>
        </div>
        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">Saídas do mês por categoria</h2>
          <Barras itens={r.saidasPorCategoriaMes.map((c) => ({ rotulo: c.categoria, valor: c.valor }))} />
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Próximos 30 dias e atrasados</h2>
          <Lista itens={[...r.atrasados.itens, ...r.proximosVencimentos]} />
        </div>
        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">Custo fixo mensal (recorrentes)</h2>
          <Barras itens={r.custoFixoMensal.map((c) => ({ rotulo: c.categoria, valor: c.valor }))} />
        </div>
      </section>
    </div>
  );
}

function Lista({ itens }: { itens: Awaited<ReturnType<typeof resumo>>["proximosVencimentos"] }) {
  if (!itens.length) return <p className="text-sm text-stone-500">Nada pendente.</p>;
  return (
    <ul className="divide-y divide-stone-100 text-sm">
      {itens.map((l) => (
        <li key={l.id} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <div className="truncate">{l.descricao}</div>
            <div className="text-xs text-stone-500">{dataBR(l.vencimento)} · {l.categoria}{l.parceiro ? ` · ${l.parceiro}` : ""}</div>
          </div>
          <div className="flex items-center gap-2">
            <Selo status={l.status} atrasado={l.atrasado} />
            <span className={`tabular-nums ${l.tipo === "entrada" ? "text-emerald-700" : "text-rose-700"}`}>
              {l.tipo === "entrada" ? "+" : "−"}{brl(l.valor)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
