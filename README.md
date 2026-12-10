# Agente Financeiro

Sistema financeiro web da empresa + **Clara**, agente de IA que opera o sistema pelo chat.

## O que tem (MVP)

- **Painel de caixa**: caixa hoje, projeção de 30 dias, entradas/saídas e resultado do mês, atrasados, comissões a pagar, fluxo realizado de 6 meses, saídas por categoria e custo fixo mensal.
- **Lançamentos**: entradas e saídas, previsto/pago, atrasado automático, recorrência mensal/anual (gera as próximas ocorrências), filtros por mês, tipo, status, categoria e busca.
- **Categorias**: pró-labore, ferramentas e sistemas, assinaturas, comissões de parceiros, parceiros e fornecedores, equipe, tráfego, impostos, despesas gerais; entradas por vendas/serviços, mensalidades, aportes.
- **Parceiros e comissões**: cadastro com % de comissão; entrada ligada a um parceiro gera a comissão a pagar automaticamente.
- **Clara (IA)**: chat que consulta o caixa, lista lançamentos, lança entradas/saídas (inclusive recorrentes), marca como pago e cadastra parceiros. Não apaga nem altera valores.

## Stack

Next.js 16 (App Router) · Tailwind 4 · AI SDK 7 (Vercel AI Gateway) · Postgres (Neon) em produção, PGlite local sem configuração.

## Rodar local

```bash
npm install
cp .env.example .env.local   # coloque AI_GATEWAY_API_KEY para o chat funcionar
npm run dev
```

Sem `DATABASE_URL`, os dados ficam em `.data/pglite` (local).

## Variáveis

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon). Obrigatória em produção, senão os dados não persistem. |
| `AI_GATEWAY_API_KEY` | Chave do Vercel AI Gateway (na Vercel, o OIDC já autentica). |
| `AI_MODEL` | Opcional. Padrão `anthropic/claude-sonnet-5.5`. |
| `APP_PASSWORD` | Opcional. Ativa senha de acesso (HTTP Basic) no site inteiro. |

As tabelas são criadas automaticamente no primeiro acesso.
