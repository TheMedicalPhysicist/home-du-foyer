import { SUPPR, nouvelId } from './useHome.js';
import { aujourdhui } from './lib/dates.js';
import { aQui, PERSONNES, faitsAnciens, uneFois } from './lib/home.js';
import { vibrer } from './ui.jsx';

/** Marque une tâche comme faite (par la personne du compte, sinon celle dont c'était le tour), avec « Annuler ». */
export function faireTache({ d, ecrire, montrer, qui }, id, par) {
  const t = d.taches[id];
  if (!t) return;
  vibrer();
  const p = par || qui || aQui(t) || '';
  const fid = nouvelId();
  const le = aujourdhui();
  const vieux = faitsAnciens(d.faits, le);
  if (uneFois(t)) {
    // Tâche ponctuelle (petits travaux) : elle quitte la liste, mais reste dans le journal.
    ecrire({ [`taches.${id}`]: SUPPR, [`faits.${fid}`]: { t: id, nom: t.nom, par: p, le, h: new Date().toISOString() } });
    montrer(`${t.nom} : terminé ✓`, () => ecrire({ [`taches.${id}`]: t, [`faits.${fid}`]: SUPPR }));
    return;
  }
  ecrire({
    [`taches.${id}.derniere`]: le,
    [`taches.${id}.dernierPar`]: p,
    [`taches.${id}.reporte`]: SUPPR,
    [`faits.${fid}`]: { t: id, nom: t.nom, par: p, le, h: new Date().toISOString() },
    ...Object.fromEntries(vieux.map((x) => [`faits.${x}`, SUPPR])),
  });
  montrer(`${t.nom} : fait${p ? ` par ${PERSONNES[p]}` : ''} ✓`, () => ecrire({
    [`taches.${id}.derniere`]: t.derniere || SUPPR,
    [`taches.${id}.dernierPar`]: t.dernierPar || SUPPR,
    [`taches.${id}.reporte`]: t.reporte || SUPPR,
    [`faits.${fid}`]: SUPPR,
  }));
}

/** Réduit une photo à 320 px de côté (JPEG) pour qu'elle tienne dans la base sans stockage de fichiers. */
export function photoReduite(fichier, cote = 320) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = cote;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, cote, cote);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => ko(new Error('Photo illisible.'));
    img.src = URL.createObjectURL(fichier);
  });
}
