"use server";
import { revalidatePath } from "next/cache";
import * as fin from "@/lib/financeiro";
import { paraCentavos, hoje } from "@/lib/formato";
import type { Tipo } from "@/lib/categorias";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function atualizar() {
  revalidatePath("/", "layout");
}

export type Estado = { erro?: string; ok?: string } | null;

export async function criarLancamentoAction(_: Estado, f: FormData): Promise<Estado> {
  try {
    const recorrencia = (txt(f, "recorrencia") || "unica") as "unica" | "mensal" | "anual";
    const criados = await fin.criarLancamento({
      tipo: txt(f, "tipo") as Tipo,
      categoria: txt(f, "categoria"),
      descricao: txt(f, "descricao"),
      valor: paraCentavos(txt(f, "valor")),
      vencimento: txt(f, "vencimento") || hoje(),
      pago: f.get("pago") === "on",
      parceiroId: txt(f, "parceiroId") || null,
      recorrencia,
      meses: Number(txt(f, "meses")) || undefined,
      obs: txt(f, "obs") || null,
    });
    atualizar();
    return { ok: `${criados.length} lançamento(s) criado(s).` };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

export async function marcarPagoAction(id: string) {
  await fin.marcarPago(id);
  atualizar();
}

export async function reabrirAction(id: string) {
  await fin.reabrir(id);
  atualizar();
}

export async function excluirLancamentoAction(id: string, todaSerie: boolean) {
  await fin.excluirLancamento(id, todaSerie);
  atualizar();
}

export async function criarParceiroAction(_: Estado, f: FormData): Promise<Estado> {
  try {
    const nome = txt(f, "nome");
    if (!nome) throw new Error("Informe o nome");
    await fin.criarParceiro({
      nome,
      tipo: txt(f, "tipo") || "parceiro",
      comissaoPct: Number(txt(f, "comissaoPct").replace(",", ".")) || 0,
      contato: txt(f, "contato") || null,
      obs: txt(f, "obs") || null,
    });
    atualizar();
    return { ok: "Cadastrado." };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

export async function excluirParceiroAction(id: string) {
  await fin.excluirParceiro(id);
  atualizar();
}

export async function saldoInicialAction(_: Estado, f: FormData): Promise<Estado> {
  try {
    await fin.definirSaldoInicial(txt(f, "contaId") || "principal", paraCentavos(txt(f, "saldo") || "0"));
    atualizar();
    return { ok: "Saldo atualizado." };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}
