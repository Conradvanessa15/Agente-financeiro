"use client";
import { useChat } from "@ai-sdk/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const NOMES: Record<string, string> = {
  resumo_caixa: "Consultando o caixa",
  listar_lancamentos: "Buscando lançamentos",
  criar_lancamento: "Lançando",
  marcar_como_pago: "Marcando como pago",
  buscar_parceiro: "Procurando parceiro",
  criar_parceiro: "Cadastrando parceiro",
};

const SUGESTOES = [
  "Como está o caixa hoje?",
  "O que vence nos próximos 7 dias?",
  "Lança pró-labore de R$ 5.000 todo dia 5, começando este mês",
  "Quanto gastei com ferramentas e assinaturas este mês?",
];

export function Chat() {
  const [input, setInput] = useState("");
  const router = useRouter();
  const { messages, sendMessage, status, error } = useChat({
    onFinish: () => router.refresh(),
  });
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => fim.current?.scrollIntoView({ behavior: "smooth" }), [messages]);
  const ocupado = status === "submitted" || status === "streaming";
  const enviar = (t: string) => { if (t.trim() && !ocupado) { sendMessage({ text: t }); setInput(""); } };

  return (
    <div className="card flex h-[70vh] flex-col p-0">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {!messages.length && (
          <div className="flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <button key={s} onClick={() => enviar(s)} className="rounded-full border border-stone-200 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-50">{s}</button>
            ))}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={`max-w-[85%] space-y-1 whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "bg-stone-900 text-white" : "bg-stone-100"}`}>
              {m.parts.map((p, i) => {
                if (p.type === "text") return <div key={i}>{p.text}</div>;
                if (p.type.startsWith("tool-")) {
                  const nome = p.type.slice(5);
                  const st = "state" in p ? p.state : "";
                  return (
                    <div key={i} className="text-xs text-stone-500">
                      {st === "output-available" ? "✓" : st === "output-error" ? "⚠" : "…"} {NOMES[nome] ?? nome}
                    </div>
                  );
                }
                return null;
              })}
            </div>
          </div>
        ))}
        {status === "submitted" && <div className="text-xs text-stone-500">Clara está pensando…</div>}
        {error && <div className="text-sm text-rose-700">Erro: {error.message}</div>}
        <div ref={fim} />
      </div>
      <form className="flex gap-2 border-t border-stone-200 p-3" onSubmit={(e) => { e.preventDefault(); enviar(input); }}>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Fale com a Clara…" />
        <button className="btn" disabled={ocupado || !input.trim()}>Enviar</button>
      </form>
    </div>
  );
}
