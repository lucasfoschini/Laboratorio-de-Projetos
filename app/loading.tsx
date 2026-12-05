/** Três nós ligados, pulsando em sequência (CSS puro; reduced-motion tratado globalmente). */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="min-h-[50vh] flex items-center justify-center">
      <span className="sr-only">Carregando…</span>
      <div aria-hidden className="flex items-center">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center">
            {i > 0 && <span className="w-6 h-px bg-line-strong" />}
            <span
              className="w-2 h-2 rounded-full bg-signal animate-pulse"
              style={{ animationDelay: `${i * 180}ms` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
