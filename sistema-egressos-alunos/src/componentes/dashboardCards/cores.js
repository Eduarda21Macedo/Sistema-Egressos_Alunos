// Cores para os gráficos (Recharts não aceita classe CSS).
// Lê os tokens do Design System / dashboard.css; se o token não existir, usa o valor de fallback.
const css = (variavel, fallback) => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(variavel).trim() || fallback;
};

export const COR = {
  primaria: css('--pal-navy-800', '#152638'),
  primariaEscura: css('--pal-navy-900', '#111f2f'),
  perigo: css('--pal-navy-800', '#152638'), // série única de trancamento/evasão (a paleta não tem vermelho)
  verde: css('--pal-teal-600', '#2bbaa2'),
};
