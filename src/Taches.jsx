import { useRef, useState } from 'react';
import { SUPPR, nouvelId } from './useHome.js';
import { aujourdhui, quand, dateCourte, ecart, ajouter, nomMois } from './lib/dates.js';
import { parMois, tachesTriees, compteurs, libelleFreq, FREQUENCES, PIECES, piece, PERSONNES, MODELES_TACHES, prochaine } from './lib/home.js';
import { IC, Icone, Feuille, useFete, Confettis } from './ui.jsx';
import { faireTache } from './actions.js';

export function libelleEtat(t) {
  if (t.etat === 'retard') return `en retard de ${-t.jours} j`;
  if (t.etat === 'jour') return "aujourd'hui";
  return quand(t.prochaine);
}

/** Une ligne de tâche : rond à cocher (fait), nom (ouvre la fiche). Glisser vers la droite = fait. */
export function LigneTache({ t, ctx, onOuvrir, sansPiece }) {
  const p = piece(t.piece);
  const [fini, setFini] = useState(false);
  const [dx, setDx] = useState(0);
  const depart = useRef(null);
  const vientDeGlisser = useRef(false);
  const finir = () => {
    if (fini) return;
    setFini(true);
    // Le temps de voir la coche se remplir avant que la ligne ne change de place.
    setTimeout(() => { faireTache(ctx, t.id); setFini(false); setDx(0); }, 420);
  };
  const toucher = {
    onPointerDown: (e) => { if (e.pointerType !== 'mouse') depart.current = { x: e.clientX, y: e.clientY, actif: false }; },
    onPointerMove: (e) => {
      const d = depart.current;
      if (!d) return;
      const x = e.clientX - d.x, y = e.clientY - d.y;
      if (!d.actif && Math.abs(y) > 12) { depart.current = null; setDx(0); return; }
      if (x > 10) { d.actif = true; setDx(Math.min(x, 140)); }
    },
    onPointerUp: () => {
      const d = depart.current; depart.current = null;
      if (d?.actif) { vientDeGlisser.current = true; setTimeout(() => { vientDeGlisser.current = false; }, 80); }
      if (d?.actif && dx > 90) finir(); else setDx(0);
    },
    onPointerCancel: () => { depart.current = null; setDx(0); },
  };
  return (
    <li className={'article tache e-' + t.etat + (fini ? ' fini' : '')} {...toucher}>
      <span className="glisse-fond" aria-hidden="true" style={{ opacity: Math.min(1, dx / 90) }}>✓ Fait</span>
      <div className="glisse" style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}>
        <button className="case-cocher" aria-label={`${t.nom} : marquer comme fait`} onClick={() => !vientDeGlisser.current && finir()}>
          <span className="rond-coche">{fini && <Icone d={IC.check} taille={16} />}</span>
        </button>
        <button className="article-txt" onClick={() => !vientDeGlisser.current && onOuvrir(t.id)}>
          <span className="article-nom">{sansPiece ? '' : <span aria-hidden="true">{p[2]} </span>}{t.nom}</span>
          <span className="article-sous">
            <span className={'echeance e-' + t.etat}>{libelleEtat(t)}</span> · {libelleFreq(t.freq)}
          </span>
        </button>
        {t.aQui && <span className={'tag ' + t.aQui}>{PERSONNES[t.aQui]}</span>}
      </div>
    </li>
  );
}

export default function Taches({ d, ecrire, qui, montrer }) {
  const [vue, setVue] = useState(() => localStorage.getItem('home-vue-taches') || 'date');
  const [filtre, setFiltre] = useState('tous');
  const [edition, setEdition] = useState(null); // id, ou 'nouvelle'
  const [modeles, setModeles] = useState(false);
  const ctx = { d, ecrire, montrer, qui };
  const toutes = tachesTriees(d.taches);
  const liste = toutes.filter((t) => filtre === 'tous' || t.aQui === filtre || t.aQui === '');
  const mois = aujourdhui().slice(0, 7);
  const c = compteurs(d.faits, mois);
  const total = c.flo + c.laura;
  const fete = useFete(toutes.filter((t) => t.jours <= 0).length);
  const enPause = Object.entries(d.taches).filter(([, t]) => t.pause);
  const changerVue = (v) => { setVue(v); localStorage.setItem('home-vue-taches', v); };

  const groupes = vue === 'piece'
    ? PIECES.map(([k, label, em]) => ({ k, titre: `${em} ${label}`, taches: liste.filter((t) => (t.piece || 'general') === k) }))
    : [
      { k: 'retard', titre: 'En retard', taches: liste.filter((t) => t.etat === 'retard') },
      { k: 'jour', titre: "Aujourd'hui", taches: liste.filter((t) => t.etat === 'jour') },
      { k: 'semaine', titre: 'Cette semaine', taches: liste.filter((t) => t.jours > 0 && t.jours <= 7) },
      { k: 'plus', titre: 'Plus tard', taches: liste.filter((t) => t.jours > 7) },
    ];

  if (!toutes.length && !enPause.length) {
    return (
      <div className="pile large">
        <div className="carte vide">
          <span className="grand-emoji" aria-hidden="true">🧽</span>
          <b>Aucune tâche pour l'instant</b>
          <p className="muet">Choisissez dans une liste de tâches courantes (litière, draps, aspirateur…) ou créez les vôtres. Chacune revient toute seule à sa date.</p>
          <button className="btn-noir" onClick={() => setModeles(true)}>Choisir des tâches courantes</button>
          <button className="lien" onClick={() => setEdition('nouvelle')}>Créer une tâche</button>
        </div>
        {modeles && <Modeles d={d} ecrire={ecrire} onFermer={() => setModeles(false)} />}
        {edition && <EditionTache id={edition} d={d} ecrire={ecrire} ctx={ctx} montrer={montrer} onFermer={() => setEdition(null)} />}
      </div>
    );
  }

  return (
    <div className="pile large">
      <div className="carte">
        <div className="titre-ligne">
          <span className="lbl">Ce mois-ci</span>
          <span className="petit muet">{total} tâche{total > 1 ? 's' : ''} faite{total > 1 ? 's' : ''}</span>
        </div>
        <div className="partage-taches" aria-label={`Flo ${c.flo}, Laura ${c.laura}`}>
          <span className="fond-flo" style={{ flex: c.flo || (total ? 0 : 1) }} />
          <span className="fond-laura" style={{ flex: c.laura || (total ? 0 : 1) }} />
        </div>
        <div className="titre-ligne">
          <span><b className="c-flo">Flo</b> {c.flo}</span>
          <span><b className="c-laura">Laura</b> {c.laura}</span>
        </div>
      </div>

      <Semaine taches={toutes} />

      <div className="barre-outils">
        <div className="segment petit-seg" role="group" aria-label="Classer">
          <button aria-pressed={vue === 'date'} onClick={() => changerVue('date')}>Par date</button>
          <button aria-pressed={vue === 'piece'} onClick={() => changerVue('piece')}>Par pièce</button>
        </div>
        <div className="segment petit-seg" role="group" aria-label="Pour qui">
          <button aria-pressed={filtre === 'tous'} onClick={() => setFiltre('tous')}>Tous</button>
          {Object.entries(PERSONNES).map(([k, v]) => <button key={k} aria-pressed={filtre === k} onClick={() => setFiltre(k)}>{v}</button>)}
        </div>
        <button className="btn-noir avec-ico" onClick={() => setEdition('nouvelle')}><Icone d={IC.plus} taille={18} /> Tâche</button>
      </div>

      <div className="grille-groupes">
      {groupes.filter((g) => g.taches.length).map((g) => (
        <section key={g.k} className={'carte rayon groupe-' + g.k} aria-label={g.titre}>
          <h2 className="rayon-titre">{g.titre} <span className="muet petit">{g.taches.length}</span></h2>
          <ul className="articles">
            {g.taches.map((t) => <LigneTache key={t.id} t={t} ctx={ctx} onOuvrir={setEdition} sansPiece={vue === 'piece'} />)}
          </ul>
        </section>
      ))}
      </div>
      {!liste.length && <p className="muet">Rien pour {PERSONNES[filtre]} en ce moment.</p>}

      {enPause.length > 0 && (
        <details className="carte placard">
          <summary><b>En pause</b> <span className="muet">({enPause.length})</span></summary>
          <ul className="articles">
            {enPause.map(([id, t]) => (
              <li key={id} className="article">
                <button className="article-txt" onClick={() => setEdition(id)}><span className="article-nom">{t.nom}</span><span className="article-sous">{libelleFreq(t.freq)}</span></button>
                <button className="lien" onClick={() => ecrire({ [`taches.${id}.pause`]: SUPPR })}>Reprendre</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Journal faits={d.faits} taches={d.taches} />
      <Bilan faits={d.faits} />
      <Absence d={d} ecrire={ecrire} montrer={montrer} />
      <button className="lien" onClick={() => setModeles(true)}>Ajouter des tâches courantes</button>

      {fete && <Confettis />}
      {modeles && <Modeles d={d} ecrire={ecrire} onFermer={() => setModeles(false)} />}
      {edition && <EditionTache id={edition} d={d} ecrire={ecrire} ctx={ctx} montrer={montrer} onFermer={() => setEdition(null)} />}
    </div>
  );
}

const cleFreq = (f) => `${f.n}-${f.u}`;

export function EditionTache({ id, d, ecrire, ctx, montrer, onFermer }) {
  const nouvelle = id === 'nouvelle';
  const [brouillon, setBrouillon] = useState(() => (nouvelle
    ? { nom: '', piece: 'general', freq: { n: 1, u: 'semaine' }, qui: 'tour', debut: aujourdhui() }
    : { ...d.taches[id] }));
  const t = brouillon;
  const maj = (champ, v) => {
    setBrouillon({ ...t, [champ]: v === SUPPR ? undefined : v });
    if (!nouvelle) ecrire({ [`taches.${id}.${champ}`]: v });
  };
  const creer = () => {
    if (!t.nom.trim()) return;
    ecrire({ [`taches.${nouvelId()}`]: { ...t, nom: t.nom.trim(), creeLe: aujourdhui() } });
    onFermer();
  };
  const supprimer = () => {
    const sauve = d.taches[id];
    ecrire({ [`taches.${id}`]: SUPPR });
    onFermer();
    montrer(`${sauve.nom} supprimée.`, () => ecrire({ [`taches.${id}`]: sauve }));
  };
  const historique = nouvelle ? [] : Object.values(d.faits).filter((f) => f.t === id).sort((a, b) => b.le.localeCompare(a.le)).slice(0, 8);
  const proch = nouvelle ? null : prochaine(t);

  return (
    <Feuille titre={nouvelle ? 'Nouvelle tâche' : t.nom || 'Tâche'} onFermer={onFermer}
      pied={nouvelle
        ? <><button className="lien" onClick={onFermer}>Annuler</button><button className="btn-noir" disabled={!t.nom.trim()} onClick={creer}>Créer</button></>
        : <><button className="lien rouge" onClick={supprimer}>Supprimer</button><button className="btn-noir" onClick={onFermer}>OK</button></>}>
      {!nouvelle && (
        <div className="carte-interne pile serre">
          <span className="petit muet">Prochaine fois</span>
          <b>{dateCourte(proch)} · {quand(proch)}</b>
          <div className="puces">
            {Object.entries(PERSONNES).map(([k, v]) => (
              <button key={k} className="puce" onClick={() => { faireTache(ctx, id, k); onFermer(); }}>✓ Fait par {v}</button>
            ))}
          </div>
          <div className="puces">
            {[[1, 'Demain'], [3, 'Dans 3 jours'], [7, 'Dans 1 semaine']].map(([n, l]) => (
              <button key={n} className="puce pointillee" onClick={() => {
                const avant = d.taches[id].reporte;
                ecrire({ [`taches.${id}.reporte`]: ajouter(aujourdhui(), n) });
                onFermer();
                montrer(`${t.nom} : remis à ${l.toLowerCase()}.`, () => ecrire({ [`taches.${id}.reporte`]: avant || SUPPR }));
              }}>⏰ {l}</button>
            ))}
          </div>
        </div>
      )}
      <label className="champ"><span className="lbl">Nom</span>
        <input data-focus={nouvelle ? '' : undefined} className="in" value={t.nom} placeholder="ex. Arroser les plantes, changer l'ampoule du couloir" onChange={(e) => maj('nom', e.target.value)} /></label>
      <label className="champ"><span className="lbl">Revient</span>
        <select className="in" value={cleFreq(t.freq)} onChange={(e) => { const [n, u] = e.target.value.split('-'); maj('freq', { n: Number(n), u }); }}>
          {FREQUENCES.map(([n, u, l]) => <option key={`${n}-${u}`} value={`${n}-${u}`}>{l}</option>)}
        </select></label>
      <span className="lbl">Qui s'en occupe</span>
      <div className="segment segment-large">
        <button aria-pressed={t.qui === 'tour'} onClick={() => maj('qui', 'tour')}>Tour à tour</button>
        {Object.entries(PERSONNES).map(([k, v]) => <button key={k} aria-pressed={t.qui === k} onClick={() => maj('qui', k)}>{v}</button>)}
        <button aria-pressed={!t.qui} onClick={() => maj('qui', '')}>Les deux</button>
      </div>
      <label className="champ"><span className="lbl">Pièce</span>
        <select className="in" value={t.piece || 'general'} onChange={(e) => maj('piece', e.target.value)}>
          {PIECES.map(([k, l, em]) => <option key={k} value={k}>{em} {l}</option>)}
        </select></label>
      {nouvelle && (
        <label className="champ"><span className="lbl">{t.freq?.u === 'une' ? 'À faire le' : 'À faire la première fois le'}</span>
          <input className="in" type="date" value={t.debut} onChange={(e) => maj('debut', e.target.value || aujourdhui())} /></label>
      )}
      {!nouvelle && (
        <label className="case">
          <input type="checkbox" checked={Boolean(t.pause)} onChange={(e) => maj('pause', e.target.checked ? true : SUPPR)} />
          Mettre en pause (vacances, absence…)
        </label>
      )}
      {historique.length > 0 && (
        <div className="pile serre">
          <span className="lbl">Dernières fois</span>
          {historique.map((f, i) => (
            <span key={i} className="petit">{dateCourte(f.le)} · {f.par ? PERSONNES[f.par] : '—'} <span className="muet">({ecart(f.le, aujourdhui())} j)</span></span>
          ))}
        </div>
      )}
    </Feuille>
  );
}

function Modeles({ d, ecrire, onFermer }) {
  const existants = new Set(Object.values(d.taches).map((t) => t.nom.toLowerCase()));
  const dispo = MODELES_TACHES.filter((m) => !existants.has(m.nom.toLowerCase()));
  const [choix, setChoix] = useState(() => new Set(dispo.map((m) => m.nom)));
  const basculer = (nom) => { const s = new Set(choix); if (s.has(nom)) s.delete(nom); else s.add(nom); setChoix(s); };
  const ajouter = () => {
    const ici = aujourdhui();
    ecrire(Object.fromEntries(dispo.filter((m) => choix.has(m.nom)).map((m) => [`taches.${nouvelId()}`, { ...m, debut: ici, creeLe: ici }])));
    onFermer();
  };
  return (
    <Feuille titre="Tâches courantes" onFermer={onFermer}
      pied={<><button className="lien" onClick={onFermer}>Annuler</button><button className="btn-noir" disabled={!choix.size} onClick={ajouter}>Ajouter {choix.size || ''}</button></>}>
      <p className="muet petit">Décochez ce qui ne vous concerne pas. Fréquence et personne se changent ensuite en touchant la tâche.</p>
      {dispo.length === 0 && <p>Toutes les tâches courantes sont déjà dans votre liste.</p>}
      {dispo.map((m) => (
        <label key={m.nom} className="case modele">
          <input type="checkbox" checked={choix.has(m.nom)} onChange={() => basculer(m.nom)} />
          <span className="pile serre"><span>{piece(m.piece)[2]} {m.nom}</span><span className="petit muet">{libelleFreq(m.freq)}{m.qui === 'tour' ? ' · chacun son tour' : ''}</span></span>
        </label>
      ))}
    </Feuille>
  );
}

const JOURS_C = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

/** Les 7 prochains jours : combien de tâches tombent chaque jour (les retards comptent pour aujourd'hui). */
function Semaine({ taches }) {
  const ici = aujourdhui();
  const jours = Array.from({ length: 7 }, (_, i) => ajouter(ici, i));
  const nb = (j, i) => taches.filter((t) => (i === 0 ? t.jours <= 0 : t.prochaine === j)).length;
  const max = Math.max(1, ...jours.map(nb));
  return (
    <div className="carte semaine-taches" aria-label="Les 7 prochains jours">
      {jours.map((j, i) => {
        const n = nb(j, i);
        return (
          <div key={j} className={'sj' + (i === 0 ? ' auj' : '')}>
            <span className="sj-barre"><span style={{ height: `${(n / max) * 100}%` }} /></span>
            <b>{n || '·'}</b>
            <span className="petit muet">{i === 0 ? "auj." : JOURS_C[new Date(j + 'T12:00').getDay()]}</span>
          </div>
        );
      })}
    </div>
  );
}

function ilYa(h) {
  const m = Math.round((Date.now() - new Date(h)) / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  if (m < 60 * 24) return `il y a ${Math.round(m / 60)} h`;
  return quand(h.slice(0, 10));
}

/** Les dernières tâches faites, par qui et quand. */
function Journal({ faits, taches }) {
  const liste = Object.values(faits || {}).sort((a, b) => (b.h || b.le).localeCompare(a.h || a.le)).slice(0, 8);
  if (!liste.length) return null;
  return (
    <details className="carte placard journal">
      <summary><b>Journal</b> <span className="muet">(dernières tâches faites)</span></summary>
      <ul className="articles">
        {liste.map((f, i) => (
          <li key={i} className="article">
            <span className={'point-qui ' + (f.par || 'personne')} aria-hidden="true">{f.par ? PERSONNES[f.par][0] : '?'}</span>
            <span className="article-txt">
              <span className="article-nom">{f.nom || taches?.[f.t]?.nom || "Tâche"}</span>
              <span className="article-sous">{f.par ? PERSONNES[f.par] : 'Quelqu\'un'} · {f.h ? ilYa(f.h) : quand(f.le)}</span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Avant de partir : toutes les tâches qui tomberaient pendant l'absence sont remises au jour du retour. */
function Absence({ d, ecrire, montrer }) {
  const [ouvert, setOuvert] = useState(false);
  const [retour, setRetour] = useState(() => ajouter(aujourdhui(), 7));
  const concernees = tachesTriees(d.taches).filter((t) => t.prochaine < retour);
  const partir = () => {
    const avant = Object.fromEntries(concernees.map((t) => [`taches.${t.id}.reporte`, d.taches[t.id].reporte || SUPPR]));
    ecrire(Object.fromEntries(concernees.map((t) => [`taches.${t.id}.reporte`, retour])));
    setOuvert(false);
    montrer(`${concernees.length} tâche${concernees.length > 1 ? 's' : ''} remise${concernees.length > 1 ? 's' : ''} au ${dateCourte(retour)}. Bonnes vacances !`, () => ecrire(avant));
  };
  return (
    <>
      <button className="lien" onClick={() => setOuvert(true)}>🧳 On part quelques jours</button>
      {ouvert && (
        <Feuille titre="On part quelques jours" onFermer={() => setOuvert(false)}
          pied={<><button className="lien" onClick={() => setOuvert(false)}>Annuler</button><button className="btn-noir" disabled={!concernees.length} onClick={partir}>Remettre {concernees.length} tâche{concernees.length > 1 ? 's' : ''}</button></>}>
          <p className="muet">Les tâches qui tomberaient pendant votre absence reviendront le jour du retour, au lieu de s'accumuler en retard.</p>
          <label className="champ"><span className="lbl">Retour le</span>
            <input className="in" type="date" min={ajouter(aujourdhui(), 1)} value={retour} onChange={(e) => setRetour(e.target.value || ajouter(aujourdhui(), 1))} /></label>
          <p className="petit muet">Pensez au gardien des chats : sa fiche se partage depuis l'onglet Animaux.</p>
        </Feuille>
      )}
    </>
  );
}

/** Qui a fait combien de tâches, mois par mois. */
function Bilan({ faits }) {
  const mois = parMois(faits);
  const max = Math.max(1, ...mois.flatMap((m) => [m.flo, m.laura]));
  if (!mois.some((m) => m.flo + m.laura)) return null;
  const tot = mois.reduce((a, m) => ({ flo: a.flo + m.flo, laura: a.laura + m.laura }), { flo: 0, laura: 0 });
  return (
    <details className="carte placard">
      <summary><b>Bilan des 6 derniers mois</b> <span className="muet">(Flo {tot.flo} · Laura {tot.laura})</span></summary>
      <div className="bilan-mois" role="img" aria-label={mois.map((m) => `${nomMois(Number(m.mois.slice(5)) - 1)} : Flo ${m.flo}, Laura ${m.laura}`).join(' ; ')}>
        {mois.map((m) => (
          <div key={m.mois} className="bm">
            <div className="bm-barres">
              <span className="fond-flo" style={{ height: `${(m.flo / max) * 100}%` }} title={`Flo ${m.flo}`} />
              <span className="fond-laura" style={{ height: `${(m.laura / max) * 100}%` }} title={`Laura ${m.laura}`} />
            </div>
            <span className="petit muet">{nomMois(Number(m.mois.slice(5)) - 1).slice(0, 4)}.</span>
          </div>
        ))}
      </div>
    </details>
  );
}
