/** Estrelas só para leitura (aceita meia estrela), com o número para leitores de tela. */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const pct = (Math.round(value * 2) / 2 / 5) * 100;
  return (
    <span className="stars" style={{ fontSize: size }} role="img" aria-label={`${value.toLocaleString("pt-BR")} de 5 estrelas`}>
      <span className="off">★★★★★</span>
      <span className="on" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}
