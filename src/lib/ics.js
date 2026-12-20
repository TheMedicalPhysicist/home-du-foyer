// Fichier .ics d'un événement : un appui l'ajoute au calendrier de l'iPhone ou d'Android.
import { ajouter } from './dates.js';

const echapper = (t) => String(t || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
const compact = (iso) => iso.replace(/-/g, '');

export function texteIcs(e, maintenant = new Date()) {
  const fin = ajouter(e.fin && e.fin > e.date ? e.fin : e.date, 1); // date de fin exclue en journée entière
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Home du foyer//FR', 'BEGIN:VEVENT',
    `UID:${compact(e.date)}-${encodeURIComponent(e.titre).slice(0, 40)}@home-du-foyer`,
    `DTSTAMP:${maintenant.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`];
  if (e.heure) {
    const debut = `${compact(e.date)}T${e.heure.replace(':', '')}00`;
    const [h, m] = e.heure.split(':').map(Number);
    const finH = `${compact(e.date)}T${String(Math.min(23, h + 1)).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
    lignes.push(`DTSTART;TZID=Europe/Paris:${debut}`, `DTEND;TZID=Europe/Paris:${finH}`);
  } else {
    lignes.push(`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(fin)}`);
  }
  if (e.annuel) lignes.push('RRULE:FREQ=YEARLY');
  lignes.push(`SUMMARY:${echapper(e.type === 'anniv' ? `Anniversaire de ${e.titre}` : e.type === 'papier' ? `${e.titre} expire` : e.titre)}`);
  if (e.notes) lignes.push(`DESCRIPTION:${echapper(e.notes)}`);
  const rappel = e.rappel ?? 1;
  lignes.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel', `TRIGGER:-P${rappel}D`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return lignes.join('\r\n');
}

export const fichierIcs = (e) => 'data:text/calendar;charset=utf-8,' + encodeURIComponent(texteIcs(e));
