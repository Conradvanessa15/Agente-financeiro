import "server-only";
import { query } from "./db";
import { CATEGORIA_COMISSAO, categoriasDo, type Tipo } from "./categorias";
import { hoje, somarDias, somarMeses } from "./formato";

export type Lancamento = {
  id: string;
  tipo: Tipo;
  categoria: string;
  descricao: string;
  valor: number; // centavos
  vencimento: string;
  status: "previsto" | "pago";
  pagoEm: string | null;
  contaId: string | null;
  parceiroId: string | null;
  parceiro: string | null;
  serie: string | null;
  recorrencia: "unica" | "mensal" | "anual";
  origemId: string | null;
  criadoPor: string;
  obs: string | null;
  atrasado: boolean;
};

export type Parceiro = {
  id: string;
  nome: string;
  tipo: string;
  comissaoPct: number;
  contato: string | null;
  obs: string | null;
};

export type Conta = { id: string; nome: string; tipo: string; saldoInicial: number };

const novoId = () => crypto.randomUUID();

const SELECT_LANC = `
SELECT l.id, l.tipo, l.categoria, l.descricao, l.valor::text AS valor, l.vencimento::text AS vencimento,
       l.status, l.pago_em::text AS pago_em, l.conta_id, l.parceiro_id, p.nome AS parceiro, l.serie,
       l.recorrencia, l.origem_id, l.criado_por, l.obs
FROM lancamentos l LEFT JOIN parceiros p ON p.id = l.parceiro_id`;

function mapLanc(r: Record<string, unknown>): Lancamento {
  const vencimento = String(r.vencimento);
  const status = r.status as Lancamento["status"];
  return {
    id: String(r.id),
    tipo: r.tipo as Tipo,
    categoria: String(r.categoria),
    descricao: String(r.descricao),
    valor: Number(r.valor),
    vencimento,
    status,
    pagoEm: (r.pago_em as string) ?? null,
    contaId: (r.conta_id as string) ?? null,
    parceiroId: (r.parceiro_id as string) ?? null,
    parceiro: (r.parceiro as string) ?? null,
    serie: (r.serie as string) ?? null,
    recorrencia: r.recorrencia as Lancamento["recorrencia"],
    origemId: (r.origem_id as string) ?? null,
    criadoPor: String(r.criado_por),
    obs: (r.obs as string) ?? null,
    atrasado: status === "previsto" && vencimento < hoje(),
  };
}

export type Filtro = {
  de?: string;
  ate?: string;
  tipo?: Tipo;
  categoria?: string;
  status?: "previsto" | "pago" | "atrasado";
  parceiroId?: string;
  busca?: string;
  limite?: number;
};

export async function listarLancamentos(f: Filtro = {}): Promise<Lancamento[]> {
  const where: string[] = [];
  const p: unknown[] = [];
  const add = (sql: string, v: unknown) => { p.push(v); where.push(sql.replace("?", `$${p.length}`)); };
  if (f.de) add("l.vencimento >= ?", f.de);
  if (f.ate) add("l.vencimento <= ?", f.ate);
  if (f.tipo) add("l.tipo = ?", f.tipo);
  if (f.categoria) add("l.categoria = ?", f.categoria);
  if (f.parceiroId) add("l.parceiro_id = ?", f.parceiroId);
  if (f.busca) add("(l.descricao ILIKE ? OR p.nome ILIKE $" + (p.length + 1) + ")", `%${f.busca}%`);
  if (f.status === "atrasado") add("(l.status = 'previsto' AND l.vencimento < ?)", hoje());
  else if (f.status) add("l.status = ?", f.status);
  p.push(Math.min(f.limite ?? 500, 2000));
  const rows = await query(
    `${SELECT_LANC} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY l.vencimento DESC, l.criado_em DESC LIMIT $${p.length}`,
    p,
  );
  return rows.map(mapLanc);
}

export async function obterLancamento(id: string) {
  const rows = await query(`${SELECT_LANC} WHERE l.id = $1`, [id]);
  return rows[0] ? mapLanc(rows[0]) : null;
}

export type NovoLancamento = {
  tipo: Tipo;
  categoria: string;
  descricao: string;
  valor: number; // centavos
  vencimento: string;
  pago?: boolean;
  pagoEm?: string | null;
  contaId?: string | null;
  parceiroId?: string | null;
  recorrencia?: "unica" | "mensal" | "anual";
  meses?: number; // quantas ocorrências gerar na recorrência
  obs?: string | null;
  criadoPor?: "usuario" | "agente";
};

/** Cria o lançamento (e as repetições, se recorrente). Entradas com parceiro comissionado geram a comissão a pagar. */
export async function criarLancamento(n: NovoLancamento): Promise<Lancamento[]> {
  if (!categoriasDo(n.tipo).includes(n.categoria)) throw new Error(`Categoria inválida para ${n.tipo}: ${n.categoria}`);
  if (!Number.isInteger(n.valor) || n.valor <= 0) throw new Error("Valor deve ser positivo");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.vencimento)) throw new Error("Data inválida (use AAAA-MM-DD)");
  const rec = n.recorrencia ?? "unica";
  const qtd = rec === "unica" ? 1 : Math.max(1, Math.min(n.meses ?? (rec === "mensal" ? 12 : 3), 36));
  const serie = rec === "unica" ? null : novoId();
  const passo = rec === "anual" ? 12 : 1;
  const hj = hoje();
  const parceiro = n.parceiroId ? await obterParceiro(n.parceiroId) : null;
  if (n.parceiroId && !parceiro) throw new Error("Parceiro não encontrado");

  const criados: string[] = [];
  for (let i = 0; i < qtd; i++) {
    const venc = somarMeses(n.vencimento, i * passo);
    const pago = i === 0 && !!n.pago;
    const pagoEm = pago ? (n.pagoEm ?? (venc <= hj ? venc : hj)) : null;
    if (pagoEm && pagoEm > hj) throw new Error("Data de pagamento não pode ser no futuro");
    const id = novoId();
    await query(
      `INSERT INTO lancamentos (id, tipo, categoria, descricao, valor, vencimento, status, pago_em, conta_id, parceiro_id, serie, recorrencia, criado_por, obs)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [id, n.tipo, n.categoria, n.descricao, n.valor, venc, pago ? "pago" : "previsto", pagoEm,
       n.contaId ?? "principal", n.parceiroId ?? null, serie, rec, n.criadoPor ?? "usuario", n.obs ?? null],
    );
    criados.push(id);
    if (n.tipo === "entrada" && parceiro && parceiro.comissaoPct > 0) {
      const valorCom = Math.round((n.valor * parceiro.comissaoPct) / 100);
      if (valorCom > 0) {
        await query(
          `INSERT INTO lancamentos (id, tipo, categoria, descricao, valor, vencimento, status, conta_id, parceiro_id, origem_id, criado_por, obs)
           VALUES ($1,'saida',$2,$3,$4,$5,'previsto',$6,$7,$8,$9,$10)`,
          [novoId(), CATEGORIA_COMISSAO, `Comissão ${parceiro.comissaoPct}% – ${n.descricao}`, valorCom, venc,
           n.contaId ?? "principal", parceiro.id, id, n.criadoPor ?? "usuario", "Gerada automaticamente pela entrada"],
        );
      }
    }
  }
  const out = await Promise.all(criados.map(obterLancamento));
  return out.filter(Boolean) as Lancamento[];
}

export async function marcarPago(id: string, pagoEm?: string) {
  const data = pagoEm ?? hoje();
  if (data > hoje()) throw new Error("Data de pagamento não pode ser no futuro");
  const rows = await query(`UPDATE lancamentos SET status='pago', pago_em=$2 WHERE id=$1 RETURNING id`, [id, data]);
  if (!rows.length) throw new Error("Lançamento não encontrado");
  return obterLancamento(id);
}

export async function reabrir(id: string) {
  await query(`UPDATE lancamentos SET status='previsto', pago_em=NULL WHERE id=$1`, [id]);
}

export async function excluirLancamento(id: string, toda_serie = false) {
  const l = await obterLancamento(id);
  if (!l) return;
  const ids = toda_serie && l.serie
    ? (await query<{ id: string }>(`SELECT id FROM lancamentos WHERE serie=$1 AND status='previsto' AND vencimento >= $2`, [l.serie, l.vencimento])).map((r) => r.id)
    : [id];
  await query(`DELETE FROM lancamentos WHERE origem_id = ANY($1::text[]) AND status='previsto'`, [ids]);
  await query(`UPDATE lancamentos SET origem_id=NULL WHERE origem_id = ANY($1::text[])`, [ids]);
  await query(`DELETE FROM lancamentos WHERE id = ANY($1::text[])`, [ids]);
}

/* ---------- Parceiros e contas ---------- */

function mapParc(r: Record<string, unknown>): Parceiro {
  return {
    id: String(r.id), nome: String(r.nome), tipo: String(r.tipo), comissaoPct: Number(r.comissao_pct),
    contato: (r.contato as string) ?? null, obs: (r.obs as string) ?? null,
  };
}

export async function listarParceiros(): Promise<Parceiro[]> {
  return (await query(`SELECT * FROM parceiros ORDER BY nome`)).map(mapParc);
}

export async function obterParceiro(id: string) {
  const r = await query(`SELECT * FROM parceiros WHERE id=$1`, [id]);
  return r[0] ? mapParc(r[0]) : null;
}

export async function buscarParceiroPorNome(nome: string) {
  const r = await query(`SELECT * FROM parceiros WHERE nome ILIKE $1 ORDER BY nome LIMIT 5`, [`%${nome}%`]);
  return r.map(mapParc);
}

export async function criarParceiro(p: Omit<Parceiro, "id">) {
  const id = novoId();
  await query(`INSERT INTO parceiros (id, nome, tipo, comissao_pct, contato, obs) VALUES ($1,$2,$3,$4,$5,$6)`,
    [id, p.nome, p.tipo, p.comissaoPct, p.contato, p.obs]);
  return (await obterParceiro(id))!;
}

export async function excluirParceiro(id: string) {
  await query(`UPDATE lancamentos SET parceiro_id=NULL WHERE parceiro_id=$1`, [id]);
  await query(`DELETE FROM parceiros WHERE id=$1`, [id]);
}

export async function listarContas(): Promise<Conta[]> {
  const r = await query(`SELECT id, nome, tipo, saldo_inicial::text AS saldo_inicial FROM contas ORDER BY criado_em`);
  return r.map((x) => ({ id: String(x.id), nome: String(x.nome), tipo: String(x.tipo), saldoInicial: Number(x.saldo_inicial) }));
}

export async function definirSaldoInicial(contaId: string, centavos: number) {
  await query(`UPDATE contas SET saldo_inicial=$2 WHERE id=$1`, [contaId, centavos]);
}

/* ---------- Resumo / dashboard ---------- */

export type Resumo = {
  hoje: string;
  mes: string;
  caixaHoje: number;
  mesEntradas: { realizado: number; previsto: number };
  mesSaidas: { realizado: number; previsto: number };
  resultadoMes: number;
  proximos30: { aReceber: number; aPagar: number; saldoProjetado: number };
  atrasados: { aReceber: number; aPagar: number; itens: Lancamento[] };
  saidasPorCategoriaMes: { categoria: string; valor: number }[];
  custoFixoMensal: { categoria: string; valor: number }[];
  comissoesAPagar: number;
  historico: { mes: string; entradas: number; saidas: number }[];
  proximosVencimentos: Lancamento[];
};

export async function resumo(mesRef?: string): Promise<Resumo> {
  const hj = hoje();
  const mes = mesRef ?? hj.slice(0, 7);
  const ini = `${mes}-01`;
  const fim = somarDias(somarMeses(ini, 1), -1);
  const em30 = somarDias(hj, 30);
  const iniHist = somarMeses(`${hj.slice(0, 7)}-01`, -5);

  const [contas, todos] = await Promise.all([
    listarContas(),
    query(`${SELECT_LANC} ORDER BY l.vencimento`),
  ]);
  const ls = todos.map(mapLanc);
  const sinal = (l: Lancamento) => (l.tipo === "entrada" ? l.valor : -l.valor);

  const caixaHoje = contas.reduce((s, c) => s + c.saldoInicial, 0) +
    ls.filter((l) => l.status === "pago").reduce((s, l) => s + sinal(l), 0);

  const doMes = (l: Lancamento) => (l.status === "pago" ? l.pagoEm! : l.vencimento) >= ini && (l.status === "pago" ? l.pagoEm! : l.vencimento) <= fim;
  const soma = (arr: Lancamento[]) => arr.reduce((s, l) => s + l.valor, 0);
  const mesL = ls.filter(doMes);
  const mesEntradas = {
    realizado: soma(mesL.filter((l) => l.tipo === "entrada" && l.status === "pago")),
    previsto: soma(mesL.filter((l) => l.tipo === "entrada" && l.status === "previsto")),
  };
  const mesSaidas = {
    realizado: soma(mesL.filter((l) => l.tipo === "saida" && l.status === "pago")),
    previsto: soma(mesL.filter((l) => l.tipo === "saida" && l.status === "previsto")),
  };

  const abertos = ls.filter((l) => l.status === "previsto");
  const atrasados = abertos.filter((l) => l.vencimento < hj);
  const prox = abertos.filter((l) => l.vencimento >= hj && l.vencimento <= em30);
  const aReceber = soma(prox.filter((l) => l.tipo === "entrada"));
  const aPagarProx = soma(prox.filter((l) => l.tipo === "saida"));
  const atrasoPagar = soma(atrasados.filter((l) => l.tipo === "saida"));
  const atrasoReceber = soma(atrasados.filter((l) => l.tipo === "entrada"));

  const porCat = new Map<string, number>();
  for (const l of mesL.filter((l) => l.tipo === "saida")) porCat.set(l.categoria, (porCat.get(l.categoria) ?? 0) + l.valor);

  // Custo fixo: recorrentes mensais com vencimento no mês de referência
  const fixo = new Map<string, number>();
  for (const l of ls.filter((l) => l.tipo === "saida" && l.recorrencia === "mensal" && l.vencimento >= ini && l.vencimento <= fim))
    fixo.set(l.categoria, (fixo.get(l.categoria) ?? 0) + l.valor);

  const historico: Resumo["historico"] = [];
  for (let i = 0; i < 6; i++) {
    const m = somarMeses(iniHist, i).slice(0, 7);
    const pagos = ls.filter((l) => l.status === "pago" && l.pagoEm!.startsWith(m));
    historico.push({ mes: m, entradas: soma(pagos.filter((l) => l.tipo === "entrada")), saidas: soma(pagos.filter((l) => l.tipo === "saida")) });
  }

  const ordenar = (m: Map<string, number>) => [...m].map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor);

  return {
    hoje: hj,
    mes,
    caixaHoje,
    mesEntradas,
    mesSaidas,
    resultadoMes: mesEntradas.realizado + mesEntradas.previsto - mesSaidas.realizado - mesSaidas.previsto,
    proximos30: {
      aReceber,
      aPagar: aPagarProx + atrasoPagar,
      // Clientes atrasados não contam como entrada; contas vencidas contam como saída.
      saldoProjetado: caixaHoje + aReceber - aPagarProx - atrasoPagar,
    },
    atrasados: { aReceber: atrasoReceber, aPagar: atrasoPagar, itens: atrasados },
    saidasPorCategoriaMes: ordenar(porCat),
    custoFixoMensal: ordenar(fixo),
    comissoesAPagar: soma(abertos.filter((l) => l.categoria === CATEGORIA_COMISSAO)),
    historico,
    proximosVencimentos: prox.slice(0, 15),
  };
}
