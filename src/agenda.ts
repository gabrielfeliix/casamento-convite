// O arquivo .ics é montado aqui mesmo, sem passar por serviço de fora.
import { ACABA, COMECA, EVENTO } from './constantes.ts';

const limpo = (t: string) => t.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
/** O padrão manda dobrar linha comprida em 75 bytes: o espaço no começo diz que é a mesma linha. */
const dobrar = (l: string) => l.replace(/(.{60})(?=.)/gu, '$1\r\n ');
export function baixarAgenda() {
  const agora = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const aviso = (antes: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${limpo(EVENTO.titulo)}`, `TRIGGER:-${antes}`, 'END:VALARM'];
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gabriel e Dayseanne//Convite//PT-BR', 'BEGIN:VEVENT', 'UID:convite-2027-10-09@gabriel-e-dayseanne', `DTSTAMP:${agora}`,
    `DTSTART:${COMECA}`, `DTEND:${ACABA}`, `SUMMARY:${limpo(EVENTO.titulo)}`, `LOCATION:${limpo(EVENTO.onde)}`, `DESCRIPTION:${limpo(EVENTO.nota)}`, ...aviso('P7D'), ...aviso('P1D'), 'END:VEVENT', 'END:VCALENDAR'];
  const url = URL.createObjectURL(new Blob([linhas.map(dobrar).join('\r\n')], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = 'casamento-gabriel-e-dayseanne.ics';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
