import "server-only";

// Banco: Postgres (Neon) quando DATABASE_URL existe; senão PGlite local (arquivo em .data/).
type Row = Record<string, unknown>;
type QueryFn = (text: string, params?: unknown[]) => Promise<Row[]>;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS contas (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'conta',
  saldo_inicial BIGINT NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS parceiros (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'parceiro',
  comissao_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  contato TEXT,
  obs TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lancamentos (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada','saida')),
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL,
  valor BIGINT NOT NULL CHECK (valor > 0),
  vencimento DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'previsto' CHECK (status IN ('previsto','pago')),
  pago_em DATE,
  conta_id TEXT REFERENCES contas(id),
  parceiro_id TEXT REFERENCES parceiros(id),
  serie TEXT,
  recorrencia TEXT NOT NULL DEFAULT 'unica',
  origem_id TEXT,
  criado_por TEXT NOT NULL DEFAULT 'usuario',
  obs TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lancamentos_venc_idx ON lancamentos (vencimento);
INSERT INTO contas (id, nome, tipo, saldo_inicial) VALUES ('principal', 'Conta principal', 'conta', 0)
  ON CONFLICT (id) DO NOTHING;
`;

let ready: Promise<QueryFn> | null = null;

async function init(): Promise<QueryFn> {
  let q: QueryFn;
  if (process.env.DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    q = async (text, params = []) => (await sql.query(text, params)) as Row[];
    for (const stmt of SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) await q(stmt);
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = process.env.PGLITE_DIR ?? (process.env.VERCEL ? "/tmp/pglite" : "./.data/pglite");
    const { mkdirSync } = await import("node:fs");
    mkdirSync(dir, { recursive: true });
    const pg = new PGlite(dir);
    await pg.exec(SCHEMA);
    q = async (text, params = []) => (await pg.query<Row>(text, params)).rows;
  }
  return q;
}

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  if (!ready) ready = init().catch((e) => { ready = null; throw e; });
  const q = await ready;
  return (await q(text, params)) as T[];
}
