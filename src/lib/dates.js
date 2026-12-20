// Dates au format « AAAA-MM-JJ » (heure locale), faciles à ranger et à comparer.
const deux = (n) => String(n).padStart(2, '0');

export const versIso = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const depuisIso = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
export const aujourdhui = () => versIso(new Date());

export function ajouter(iso, n, unite = 'jour') {
  const d = depuisIso(iso);
  if (unite === 'jour') d.setDate(d.getDate() + n);
  else if (unite === 'semaine') d.setDate(d.getDate() + 7 * n);
  else if (unite === 'mois') {
    const jour = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    // 31 janvier + 1 mois = 28 ou 29 février, pas 3 mars.
    const fin = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(jour, fin));
  } else if (unite === 'an') return ajouter(iso, 12 * n, 'mois');
  return versIso(d);
}

/** Nombre de jours de a à b (positif si b est après a). */
export const ecart = (a, b) => Math.round((depuisIso(b) - depuisIso(a)) / 86400000);

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

export const dateLongue = (iso) => { const d = depuisIso(iso); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
export const dateCourte = (iso, annee = false) => {
  const d = depuisIso(iso);
  return `${d.getDate()} ${MOIS_C[d.getMonth()]}${annee ? ' ' + d.getFullYear() : ''}`;
};
export const nomMois = (i) => MOIS[i];

/** « aujourd'hui », « demain », « dans 5 jours », « il y a 3 jours »… */
export function quand(iso, ref = aujourdhui()) {
  const n = ecart(ref, iso);
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n > 1 && n < 7) return `dans ${n} jours`;
  if (n < -1 && n > -14) return `il y a ${-n} jours`;
  if (n >= 7 && n < 60) return `dans ${Math.round(n / 7)} sem.`;
  if (n <= -14 && n > -60) return `il y a ${Math.round(-n / 7)} sem.`;
  if (n >= 60 && n < 730) return `dans ${Math.round(n / 30.4)} mois`;
  if (n <= -60 && n > -730) return `il y a ${Math.round(-n / 30.4)} mois`;
  return n > 0 ? `dans ${Math.round(n / 365)} ans` : `il y a ${Math.round(-n / 365)} ans`;
}

/** Âge en années et mois à une date. */
export function age(naissance, ref = aujourdhui()) {
  const a = depuisIso(naissance), b = depuisIso(ref);
  let mois = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) mois -= 1;
  if (mois < 0) return '';
  const ans = Math.floor(mois / 12), m = mois % 12;
  if (ans === 0) return `${m} mois`;
  return `${ans} an${ans > 1 ? 's' : ''}${m ? ` et ${m} mois` : ''}`;
}
