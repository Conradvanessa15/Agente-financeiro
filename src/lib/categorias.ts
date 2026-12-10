export const CATEGORIAS_ENTRADA = [
  "Vendas e serviços",
  "Mensalidades de clientes",
  "Aportes",
  "Outras entradas",
] as const;

export const CATEGORIAS_SAIDA = [
  "Pró-labore",
  "Ferramentas e sistemas",
  "Assinaturas",
  "Comissões de parceiros",
  "Parceiros e fornecedores",
  "Equipe e freelancers",
  "Tráfego e anúncios",
  "Impostos e taxas",
  "Despesas gerais",
  "A classificar",
] as const;

export const CATEGORIA_COMISSAO = "Comissões de parceiros";

export type Tipo = "entrada" | "saida";

export function categoriasDo(tipo: Tipo): readonly string[] {
  return tipo === "entrada" ? CATEGORIAS_ENTRADA : CATEGORIAS_SAIDA;
}

export const TIPOS_PARCEIRO = ["parceiro", "cliente", "fornecedor", "sócio"] as const;
