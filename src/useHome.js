import { useCallback, useEffect, useState } from 'react';
import * as f from 'firebase/firestore';
import { db } from './firebase.js';

// Toutes les données tiennent dans un seul document Firestore, `home/principal`,
// rangées en dictionnaires (une entrée par tâche, soin, événement) : deux téléphones
// peuvent modifier des lignes différentes en même temps sans s'écraser.
// Valeur spéciale pour effacer un champ.
export const SUPPR = Symbol('supprimer');

export const VIDE = { taches: {}, faits: {}, animaux: {}, soins: {}, pesees: {}, stocks: {}, evenements: {}, profils: {}, themes: {}, reglages: {}, notifs: {} };
const complet = (d) => ({ ...VIDE, ...(d || {}) });
export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Mode démo : données dans ce navigateur seulement (adresse ?demo) ---------- */
export const DEMO = new URLSearchParams(location.search).has('demo');
const CLE_DEMO = 'home-demo';
function appliquer(objet, chemin, valeur) {
  const parts = chemin.split('.');
  let o = objet;
  for (const p of parts.slice(0, -1)) { o[p] = o[p] && typeof o[p] === 'object' ? { ...o[p] } : {}; o = o[p]; }
  const fin = parts.at(-1);
  if (valeur === SUPPR) delete o[fin]; else o[fin] = valeur;
}
function ecrireDemo(champs) {
  const d = complet(JSON.parse(localStorage.getItem(CLE_DEMO) || '{}'));
  // Copie superficielle par chemin : chaque niveau touché est recopié.
  const copie = { ...d };
  for (const [k, v] of Object.entries(champs)) {
    const racine = k.split('.')[0];
    copie[racine] = typeof copie[racine] === 'object' ? { ...copie[racine] } : copie[racine];
    appliquer(copie, k, v);
  }
  localStorage.setItem(CLE_DEMO, JSON.stringify(copie));
  window.dispatchEvent(new Event('home-demo'));
}

export function useHome(user) {
  const [donnees, setDonnees] = useState(undefined); // undefined = chargement
  const [etat, setEtat] = useState({ enAttente: false, enLigne: true });
  const [erreur, setErreur] = useState('');
  const [fs, setFs] = useState(null);

  useEffect(() => {
    if (DEMO) {
      const lire = () => setDonnees(complet(JSON.parse(localStorage.getItem(CLE_DEMO) || '{}')));
      lire();
      window.addEventListener('home-demo', lire);
      return () => window.removeEventListener('home-demo', lire);
    }
    const ref = f.doc(db, 'home', 'principal');
    setFs({ ref });
    return f.onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
        if (!snap.exists() && !snap.metadata.fromCache) {
          // Premier lancement : on crée le document vide.
          f.setDoc(ref, { creePar: user?.email || '' }, { merge: true }).catch(() => {});
        }
        setDonnees(complet(snap.data()));
        setEtat({ enAttente: snap.metadata.hasPendingWrites, enLigne: !snap.metadata.fromCache });
        setErreur('');
      }, (e) => {
        setErreur(e.code === 'permission-denied'
          ? "Ce compte Google n'a pas accès à Home du foyer (ou les règles Firestore ne sont pas encore collées)."
          : 'Connexion aux données impossible pour le moment.');
        setDonnees(complet(null));
      });
  }, [user?.uid]); // eslint-disable-line

  const ecrire = useCallback((champs) => {
    if (DEMO) return ecrireDemo(champs);
    if (!fs) return;
    const { ref } = fs;
    const c = Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v === SUPPR ? f.deleteField() : v]));
    f.updateDoc(ref, { ...c, majPar: user?.email || '', majLe: f.serverTimestamp() })
      .catch((e) => setErreur('Modification impossible : ' + (e.code || e.message)));
  }, [fs, user?.email]);

  return { donnees, etat, erreur, ecrire };
}

/**
 * Ajoute un article à la liste de l'appli « Repas et courses » (document courses/principal,
 * même projet Firebase, même règle membreDuFoyer). Rayon « Chats » pour les croquettes et la litière.
 */
export async function ajouterAuxCourses(nom, par = '', rayon = 'chats') {
  if (DEMO) return;
  await f.updateDoc(f.doc(db, 'courses', 'principal'), {
    [`liste.${nouvelId()}`]: { nom, qte: '', rayon, coche: false, par, ordre: Date.now() },
  });
}
