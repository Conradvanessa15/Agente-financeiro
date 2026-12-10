import { Chat } from "@/components/Chat";

export default function Clara() {
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold">Clara · financeiro</h1>
        <p className="text-sm text-stone-500">Peça para lançar, consultar ou analisar o caixa. Ex.: “paguei 89,90 do Canva hoje, é mensal”.</p>
      </div>
      <Chat />
    </div>
  );
}
