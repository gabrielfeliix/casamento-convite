// Endereços e textos que mudam juntos. O dia, a hora e o lugar vêm do núcleo, que é igual nos dois sites.
const NOME = 'Restaurante Tábua de Carne';
export const ENDERECO = 'Via Costeira Senador Dinarte Medeiros Mariz, 229, Parque das Dunas, Natal, RN';
const busca = encodeURIComponent(`${NOME}, ${ENDERECO}`);

export const LISTA = 'https://casamento-presentes-gd.vercel.app';
export const MAPS = `https://www.google.com/maps/search/?api=1&query=${busca}`;
export const WAZE = `https://waze.com/ul?q=${busca}&navigate=yes`;

/** Horário de Natal, que é UTC-3 o ano todo. */
export const COMECA = '20271009T182000Z', ACABA = '20271010T000000Z';
export const EVENTO = { titulo: 'Casamento de Gabriel e Dayseanne', onde: `${NOME}, ${ENDERECO}`, nota: 'A cerimônia começa às 15h20. Em seguida, a festa, no mesmo lugar.' };
export const AGENDA_GOOGLE = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: EVENTO.titulo, dates: `${COMECA}/${ACABA}`, ctz: 'America/Fortaleza', location: EVENTO.onde, details: EVENTO.nota })}`;

/** Centavos por pessoa enquanto o servidor não responde. */
export const VALOR_PADRAO = 11900;
