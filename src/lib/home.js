// Règles de l'appli Home : tâches qui reviennent, soins des chats, stocks, agenda.
// Fonctions pures (sans Firebase) : testées dans home.test.js et reprises par le script de notifications.
import { ajouter, aujourdhui, ecart, depuisIso, versIso } from './dates.js';

export const PERSONNES = { flo: 'Flo', laura: 'Laura' };
export const autre = (p) => (p === 'flo' ? 'laura' : 'flo');

/* ---------------- Tâches ---------------- */

export const FREQUENCES = [
  [0, 'une', 'Une seule fois'],
  [1, 'jour', 'Tous les jours'],
  [2, 'jour', 'Tous les 2 jours'],
  [3, 'jour', 'Tous les 3 jours'],
  [1, 'semaine', 'Chaque semaine'],
  [2, 'semaine', 'Toutes les 2 semaines'],
  [1, 'mois', 'Chaque mois'],
  [3, 'mois', 'Tous les 3 mois'],
  [6, 'mois', 'Tous les 6 mois'],
  [1, 'an', 'Chaque année'],
];
export const uneFois = (t) => t.freq?.u === 'une';
export const libelleFreq = (f) => FREQUENCES.find(([n, u]) => n === f?.n && u === f?.u)?.[2]
  || `Tous les ${f?.n} ${f?.u === 'mois' ? 'mois' : f?.u + 's'}`;

export const PIECES = [
  ['cuisine', 'Cuisine', '🍳'],
  ['salon', 'Salon', '🛋️'],
  ['sdb', 'Salle de bain', '🛁'],
  ['chambre', 'Chambre', '🛏️'],
  ['linge', 'Linge', '🧺'],
  ['chats', 'Chats', '🐈'],
  ['dehors', 'Extérieur', '🌿'],
  ['general', 'Toute la maison', '🏠'],
];
export const piece = (k) => PIECES.find((p) => p[0] === k) || PIECES.at(-1);

/** Tâches proposées au premier lancement (on garde celles qu'on veut). */
export const MODELES_TACHES = [
  { nom: 'Vider la litière', piece: 'chats', freq: { n: 1, u: 'jour' }, qui: 'tour' },
  { nom: 'Changer toute la litière', piece: 'chats', freq: { n: 2, u: 'semaine' }, qui: 'tour' },
  { nom: 'Laver les gamelles et la fontaine', piece: 'chats', freq: { n: 1, u: 'semaine' }, qui: 'tour' },
  { nom: 'Vaisselle / lave-vaisselle', piece: 'cuisine', freq: { n: 1, u: 'jour' }, qui: '' },
  { nom: 'Nettoyer le plan de travail et la plaque', piece: 'cuisine', freq: { n: 2, u: 'jour' }, qui: '' },
  { nom: 'Sortir les poubelles', piece: 'cuisine', freq: { n: 3, u: 'jour' }, qui: 'tour' },
  { nom: 'Nettoyer le frigo', piece: 'cuisine', freq: { n: 1, u: 'mois' }, qui: 'tour' },
  { nom: 'Lessive', piece: 'linge', freq: { n: 3, u: 'jour' }, qui: 'tour' },
  { nom: 'Changer les draps', piece: 'chambre', freq: { n: 2, u: 'semaine' }, qui: 'tour' },
  { nom: 'Aspirateur', piece: 'general', freq: { n: 1, u: 'semaine' }, qui: 'tour' },
  { nom: 'Serpillière', piece: 'general', freq: { n: 2, u: 'semaine' }, qui: 'tour' },
  { nom: 'Poussière', piece: 'salon', freq: { n: 2, u: 'semaine' }, qui: 'tour' },
  { nom: 'Salle de bain et lavabo', piece: 'sdb', freq: { n: 1, u: 'semaine' }, qui: 'tour' },
  { nom: 'WC', piece: 'sdb', freq: { n: 1, u: 'semaine' }, qui: 'tour' },
  { nom: 'Détartrer bouilloire et cafetière', piece: 'cuisine', freq: { n: 3, u: 'mois' }, qui: '' },
];

/** Date à laquelle la tâche revient. Jamais faite : à faire dès son jour de départ. */
export function prochaine(t) {
  const calcul = t.derniere ? ajouter(t.derniere, t.freq?.n || 1, t.freq?.u || 'semaine') : (t.debut || t.creeLe || aujourdhui());
  // « Remettre à plus tard » : la date choisie l'emporte tant qu'elle est après la date calculée.
  return t.reporte && t.reporte > calcul ? t.reporte : calcul;
}

/** À qui c'est le tour : la personne fixée, sinon l'autre que la dernière fois (« tour à tour »), sinon personne en particulier. */
export function aQui(t) {
  if (t.qui === 'flo' || t.qui === 'laura') return t.qui;
  if (t.qui === 'tour') return t.dernierPar ? autre(t.dernierPar) : (t.premier || 'flo');
  return '';
}

/** retard | jour | bientot | plus-tard, et le nombre de jours. */
export function etatTache(t, ref = aujourdhui()) {
  const n = ecart(ref, prochaine(t));
  return { jours: n, etat: n < 0 ? 'retard' : n === 0 ? 'jour' : n <= 2 ? 'bientot' : 'plus-tard' };
}

/** Tâches triées : retard d'abord, puis aujourd'hui, puis par date. */
export function tachesTriees(taches, ref = aujourdhui()) {
  return Object.entries(taches || {})
    .filter(([, t]) => !t.pause)
    .map(([id, t]) => ({ id, ...t, prochaine: prochaine(t), aQui: aQui(t), ...etatTache(t, ref) }))
    .sort((a, b) => a.jours - b.jours || a.nom.localeCompare(b.nom, 'fr'));
}

/** Qui a fait quoi sur une période (clé « AAAA-MM » ou dates). */
export function compteurs(faits, mois) {
  const c = { flo: 0, laura: 0 };
  for (const f of Object.values(faits || {})) if (f.le?.startsWith(mois) && c[f.par] !== undefined) c[f.par] += 1;
  return c;
}

/** Tâches faites par chacun sur les `n` derniers mois (du plus ancien au plus récent). */
export function parMois(faits, ref = aujourdhui(), n = 6) {
  return Array.from({ length: n }, (_, i) => {
    const mois = ajouter(`${ref.slice(0, 7)}-01`, i - n + 1, 'mois').slice(0, 7);
    return { mois, ...compteurs(faits, mois) };
  });
}

/** Historique des « fait » plus vieux que `jours` : à effacer pour garder le document léger. */
export const faitsAnciens = (faits, ref = aujourdhui(), jours = 400) => Object.entries(faits || {})
  .filter(([, f]) => f.le && ecart(f.le, ref) > jours).map(([id]) => id);

/* ---------------- Animaux ---------------- */

export const TYPES_SOINS = [
  ['vaccin', 'Vaccin', '💉', { n: 1, u: 'an' }],
  ['vermifuge', 'Vermifuge', '💊', { n: 3, u: 'mois' }],
  ['antipuce', 'Antipuces', '🪲', { n: 1, u: 'mois' }],
  ['veto', 'Visite véto', '🩺', null],
  ['autre', 'Autre soin', '🩹', null],
];
export const typeSoin = (k) => TYPES_SOINS.find((x) => x[0] === k) || TYPES_SOINS.at(-1);

/** Prochaine date proposée pour un soin fait le `le`. */
export const prochainPropose = (type, le) => { const f = typeSoin(type)[3]; return f ? ajouter(le, f.n, f.u) : ''; };

/**
 * Rappels de soins : pour chaque animal et chaque type (et nom, pour distinguer deux vaccins),
 * le soin le plus récent, s'il a une date de prochain soin.
 */
export function rappelsSoins(soins, ref = aujourdhui()) {
  const derniers = {};
  for (const [id, s] of Object.entries(soins || {})) {
    const cle = `${s.animal}|${s.type}|${s.type === 'autre' || s.type === 'vaccin' ? (s.nom || '').trim().toLowerCase() : ''}`;
    if (!derniers[cle] || s.le > derniers[cle].le) derniers[cle] = { id, ...s };
  }
  return Object.values(derniers)
    .filter((s) => s.prochain)
    .map((s) => ({ ...s, jours: ecart(ref, s.prochain) }))
    .sort((a, b) => a.jours - b.jours);
}

export const peseesDe = (pesees, animal) => Object.entries(pesees || {})
  .filter(([, p]) => p.animal === animal).map(([id, p]) => ({ id, ...p }))
  .sort((a, b) => a.le.localeCompare(b.le));

/* ---------------- Stocks (croquettes, litière…) ---------------- */

/** Jours restants avant d'en manquer, et état. */
export function etatStock(s, ref = aujourdhui()) {
  const fin = ajouter(s.achatLe, Math.max(1, s.duree || 30));
  const jours = ecart(ref, fin);
  const alerte = s.alerte ?? 7;
  return { fin, jours, etat: jours < 0 ? 'vide' : jours <= alerte ? 'bas' : 'ok', pct: Math.max(0, Math.min(1, jours / Math.max(1, s.duree || 30))) };
}

/**
 * Rachat : la durée s'ajuste toute seule sur la moyenne des 3 dernières durées réelles,
 * pour que l'estimation colle à ce que mangent vraiment Willow et Ace.
 */
export function racheter(s, ref = aujourdhui()) {
  const reelle = ecart(s.achatLe, ref);
  if (reelle < 3) return { ...s, achatLe: ref };
  const durees = [...(s.durees || []), reelle].slice(-3);
  return { ...s, achatLe: ref, durees, duree: Math.round(durees.reduce((a, b) => a + b, 0) / durees.length) };
}

/* ---------------- Agenda ---------------- */

export const TYPES_EVT = [
  ['anniv', 'Anniversaire', '🎂', { annuel: true, rappel: 7 }],
  ['rdv', 'Rendez-vous', '📅', { annuel: false, rappel: 1 }],
  ['vacances', 'Vacances', '🏖️', { annuel: false, rappel: 14 }],
  ['papier', 'Papier à renouveler', '📄', { annuel: false, rappel: 30 }],
  ['fete', 'Fête, sortie', '🎉', { annuel: false, rappel: 3 }],
  ['autre', 'Autre', '📌', { annuel: false, rappel: 1 }],
];
export const typeEvt = (k) => TYPES_EVT.find((x) => x[0] === k) || TYPES_EVT.at(-1);

/** Date de la prochaine occurrence (les anniversaires reviennent chaque année). */
export function occurrence(e, ref = aujourdhui()) {
  if (!e.annuel) return e.date;
  const d = depuisIso(e.date), r = depuisIso(ref);
  let an = r.getFullYear();
  const essai = (a) => {
    // 29 février : fêté le 28 les années non bissextiles.
    const fin = new Date(a, d.getMonth() + 1, 0).getDate();
    return versIso(new Date(a, d.getMonth(), Math.min(d.getDate(), fin)));
  };
  if (essai(an) < ref) an += 1;
  return essai(an);
}

/** Âge fêté à cette occurrence (si l'année de naissance est connue). */
export function ageFete(e, ref = aujourdhui()) {
  if (e.type !== 'anniv' || !e.anneeConnue) return null;
  const n = Number(occurrence(e, ref).slice(0, 4)) - Number(e.date.slice(0, 4));
  return n > 0 ? n : null;
}

/** Événements à venir (et en cours) triés, avec leur date d'occurrence. */
export function aVenir(evenements, ref = aujourdhui(), horizon = 400) {
  return Object.entries(evenements || {})
    .map(([id, e]) => {
      const le = occurrence(e, ref);
      const enCours = !e.annuel && e.fin && e.date <= ref && e.fin >= ref;
      return { id, ...e, le, enCours, jours: enCours ? 0 : ecart(ref, le) };
    })
    .filter((e) => e.enCours || (e.jours >= 0 && e.jours <= horizon))
    .sort((a, b) => a.jours - b.jours || a.titre.localeCompare(b.titre, 'fr'));
}

/** Événements de chaque jour d'un mois (« AAAA-MM ») : { 'AAAA-MM-JJ': { id: evt } }. Les vacances couvrent chaque jour. */
export function joursDuMois(evenements, mois) {
  const debut = `${mois}-01`;
  const out = {};
  for (const [id, e] of Object.entries(evenements || {})) {
    const le = e.annuel ? occurrence(e, debut) : e.date;
    const fin = !e.annuel && e.fin && e.fin > e.date ? e.fin : le;
    for (let j = le; j <= fin; j = ajouter(j, 1)) {
      if (j.startsWith(mois)) (out[j] ||= {})[id] = { id, ...e };
      if (j > `${mois}-31`) break;
    }
  }
  return out;
}

export const passes = (evenements, ref = aujourdhui()) => Object.entries(evenements || {})
  .filter(([, e]) => !e.annuel && (e.fin || e.date) < ref)
  .map(([id, e]) => ({ id, ...e }))
  .sort((a, b) => b.date.localeCompare(a.date));

/* ---------------- Accueil et notifications ---------------- */

/** Tout ce qui demande de l'attention aujourd'hui, du plus pressé au moins pressé. */
export function aFaire(d, ref = aujourdhui()) {
  const nomAnimal = (id) => d.animaux?.[id]?.nom || 'Chat';
  const taches = tachesTriees(d.taches, ref).filter((t) => t.jours <= 0);
  const soins = rappelsSoins(d.soins, ref).filter((s) => s.jours <= 7)
    .map((s) => ({ ...s, nomAnimal: nomAnimal(s.animal) }));
  const stocks = Object.entries(d.stocks || {}).map(([id, s]) => ({ id, ...s, ...etatStock(s, ref) })).filter((s) => s.etat !== 'ok')
    .sort((a, b) => a.jours - b.jours);
  const rappels = aVenir(d.evenements, ref, 60).filter((e) => e.enCours || e.jours <= (e.rappel ?? typeEvt(e.type)[3].rappel));
  return { taches, soins, stocks, rappels };
}

/** Numéro de téléphone trouvé dans le champ « Vétérinaire » (ex. « Dr Martin 04 76 12 34 56 »). */
export const telVeto = (t) => { const m = (t || '').match(/(\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/); return m ? m[0].replace(/[\s.-]/g, '') : ''; };
