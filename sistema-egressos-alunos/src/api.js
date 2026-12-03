// Endereço da API (Express). Em produção vem de VITE_API_URL, definido no build
// (GitHub Actions); no desenvolvimento local cai no servidor da porta 3001.
export const API = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');
