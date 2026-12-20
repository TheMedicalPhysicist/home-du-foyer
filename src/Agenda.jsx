import { useState } from 'react';
import { SUPPR, nouvelId } from './useHome.js';
import { aujourdhui, quand, dateCourte, dateLongue, depuisIso, nomMois, ajouter, ecart } from './lib/dates.js';
import { TYPES_EVT, typeEvt, aVenir, passes, ageFete, PERSONNES, joursDuMois, rappelsSoins, typeSoin } from './lib/home.js';
import { fichierIcs } from './lib/ics.js';
import { IC, Icone, Feuille } from './ui.jsx';

export function sousEvt(e) {
  const morceaux = [];
  if (e.enCours) morceaux.push(`en cours, jusqu'au ${dateCourte(e.fin)}`);
  else if (e.fin && e.fin !== e.date) morceaux.push(`${dateCourte(e.le)} → ${dateCourte(e.fin)} · ${quand(e.le)}`);
  else morceaux.push(`${dateLongue(e.le)}${e.heure ? ` à ${e.heure}` : ''} · ${quand(e.le)}`);
  const n = ageFete(e);
  if (n) morceaux.push(`${n} ans`);
  if (e.type === 'papier') morceaux.push('expire');
  return morceaux.join(' · ');
}

/** Les prochains soins des chats, montrés dans le calendrier (ils se gèrent dans Animaux). */
export const soinsCommeEvts = (d) => ({
  ...Object.fromEntries(rappelsSoins(d.soins).map((s) => [`soin-${s.id}`, {
    titre: `${d.animaux[s.animal]?.nom || 'Chat'} : ${(s.nom || typeSoin(s.type)[1]).toLowerCase()}`, type: 'soin', date: s.prochain, qui: 'tous', rappel: 0,
  }])),
  // Anniversaire de chaque chat dont on connaît la date de naissance.
  ...Object.fromEntries(Object.entries(d.animaux || {}).filter(([, a]) => a.naissance).map(([id, a]) => [`soin-anniv-${id}`, {
    titre: a.nom, type: 'anniv', date: a.naissance, annuel: true, anneeConnue: true, qui: 'tous', rappel: 1,
  }])),
});

export function LigneEvt({ e, onOuvrir }) {
  const ty = e.type === 'soin' ? ['soin', 'Soin', '🐾', { rappel: 0 }] : typeEvt(e.type);
  const urgent = e.enCours || e.jours <= (e.rappel ?? ty[3].rappel);
  return (
    <li className={'article evt' + (urgent ? ' proche' : '')}>
      <button className="article-txt avec-emoji" onClick={() => onOuvrir(e.id)}>
        <span className="emoji-evt" aria-hidden="true">{ty[2]}</span>
        <span className="pile serre">
          <span className="article-nom">{e.titre}</span>
          <span className="article-sous">{sousEvt(e)}</span>
        </span>
      </button>
      {(e.type === 'vacances' || e.type === 'fete') && !e.enCours && e.jours > 0 && e.jours <= 99 && <span className="compte-rebours">J-{e.jours}</span>}
      {e.qui && e.qui !== 'tous' && <span className={'tag ' + e.qui}>{PERSONNES[e.qui]}</span>}
    </li>
  );
}

export default function Agenda({ d, ecrire, montrer, ouvrir }) {
  const [filtre, setFiltre] = useState('tout');
  const [edition, setEdition] = useState(null); // id ou { nouveau: type, date? }
  const [jour, setJour] = useState(null);
  const liste = aVenir({ ...d.evenements, ...soinsCommeEvts(d) }).filter((e) => filtre === 'tout' || e.type === filtre);
  const duJour = jour ? Object.entries(joursDuMois({ ...d.evenements, ...soinsCommeEvts(d) }, jour.slice(0, 7))[jour] || {}).map(([, e]) => ({ ...e, ...aVenirUn(e, jour) })).filter((e) => filtre === 'tout' || e.type === filtre) : [];
  const ouvrirEvt = (id) => (String(id).startsWith('soin-') ? ouvrir('animaux') : setEdition(id));
  const anciens = passes(d.evenements).filter((e) => filtre === 'tout' || e.type === filtre);

  // Regroupés par mois.
  const groupes = [];
  for (const e of liste) {
    const dt = depuisIso(e.enCours ? aujourdhui() : e.le);
    const cle = `${dt.getFullYear()}-${dt.getMonth()}`;
    let g = groupes.at(-1);
    if (!g || g.cle !== cle) { g = { cle, titre: `${nomMois(dt.getMonth())} ${dt.getFullYear()}`, evts: [] }; groupes.push(g); }
    g.evts.push(e);
  }

  return (
    <div className="pile large">
      <div className="barre-outils">
        <div className="puces defile" role="group" aria-label="Filtrer">
          <button className={'puce' + (filtre === 'tout' ? ' active' : '')} onClick={() => setFiltre('tout')}>Tout</button>
          {TYPES_EVT.map(([k, l, em]) => <button key={k} className={'puce' + (filtre === k ? ' active' : '')} onClick={() => setFiltre(k)}>{em} {l}</button>)}
        </div>
        <button className="btn-noir avec-ico" onClick={() => setEdition({ nouveau: filtre === 'tout' ? 'rdv' : filtre })}><Icone d={IC.plus} taille={18} /> Ajouter</button>
      </div>

      <Calendrier d={d} jour={jour} setJour={setJour} filtre={filtre} />
      {jour && (
        <section className="carte rayon" aria-label={dateLongue(jour)}>
          <div className="titre-ligne">
            <h2 className="rayon-titre mois-titre">{dateLongue(jour)}</h2>
            <button className="ajout" onClick={() => setEdition({ nouveau: filtre === 'tout' ? 'rdv' : filtre, date: jour })}>+ Ce jour-là</button>
          </div>
          {duJour.length
            ? <ul className="articles">{duJour.map((e) => <LigneEvt key={e.id} e={e} onOuvrir={ouvrirEvt} />)}</ul>
            : <p className="muet petit">Rien ce jour-là.</p>}
        </section>
      )}
      {groupes.map((g) => (
        <section key={g.cle} className="carte rayon" aria-label={g.titre}>
          <h2 className="rayon-titre mois-titre">{g.titre}</h2>
          <ul className="articles">{g.evts.map((e) => <LigneEvt key={e.id} e={e} onOuvrir={ouvrirEvt} />)}</ul>
        </section>
      ))}

      {!liste.length && (
        <div className="carte vide">
          <span className="grand-emoji" aria-hidden="true">🗓️</span>
          <b>{filtre === 'tout' ? "Rien à l'agenda" : 'Rien dans cette catégorie'}</b>
          <p className="muet">Anniversaires (rappelés chaque année), vacances, rendez-vous et papiers à renouveler, avec un rappel avant la date.</p>
          <div className="puces centre">
            {TYPES_EVT.slice(0, 4).map(([k, l, em]) => <button key={k} className="puce" onClick={() => setEdition({ nouveau: k })}>{em} {l}</button>)}
          </div>
        </div>
      )}

      {anciens.length > 0 && (
        <details className="carte placard">
          <summary><b>Passés</b> <span className="muet">({anciens.length})</span></summary>
          <ul className="articles">
            {anciens.slice(0, 30).map((e) => (
              <li key={e.id} className="article">
                <button className="article-txt" onClick={() => setEdition(e.id)}>
                  <span className="article-nom">{typeEvt(e.type)[2]} {e.titre}</span>
                  <span className="article-sous">{dateCourte(e.date, true)}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {edition && <EditionEvt init={edition} d={d} ecrire={ecrire} montrer={montrer} onFermer={() => setEdition(null)} />}
    </div>
  );
}

const RAPPELS = [[0, 'Le jour même'], [1, 'La veille'], [3, '3 jours avant'], [7, '1 semaine avant'], [14, '2 semaines avant'], [30, '1 mois avant'], [60, '2 mois avant'], [90, '3 mois avant']];

export function EditionEvt({ init, d, ecrire, montrer, onFermer }) {
  const nouveau = typeof init === 'object';
  const [e, setE] = useState(() => {
    if (!nouveau) return { ...d.evenements[init] };
    const ty = typeEvt(init.nouveau);
    return { titre: '', type: ty[0], date: init.date || aujourdhui(), annuel: ty[3].annuel, anneeConnue: ty[0] === 'anniv', rappel: ty[3].rappel, qui: 'tous', notes: '' };
  });
  const maj = (champs) => setE({ ...e, ...champs });
  const ty = typeEvt(e.type);
  const enregistrer = () => {
    const propre = { ...e, titre: e.titre.trim() };
    if (!propre.fin || propre.fin < propre.date) delete propre.fin;
    if (!propre.heure) delete propre.heure;
    ecrire({ [`evenements.${nouveau ? nouvelId() : init}`]: propre });
    onFermer();
  };
  const supprimer = () => {
    const v = d.evenements[init];
    ecrire({ [`evenements.${init}`]: SUPPR });
    onFermer();
    montrer(`${v.titre} supprimé.`, () => ecrire({ [`evenements.${init}`]: v }));
  };
  const placeholder = { anniv: 'ex. Laura, Maman, Willow', papier: "ex. Carte d'identité de Flo", vacances: 'ex. Ski à Annecy', rdv: 'ex. Dentiste Laura', fete: 'ex. Mariage de Léa' }[e.type] || '';

  return (
    <Feuille titre={nouveau ? 'Ajouter à l\'agenda' : e.titre || 'Événement'} onFermer={onFermer}
      pied={<>{nouveau ? <button className="lien" onClick={onFermer}>Annuler</button> : <button className="lien rouge" onClick={supprimer}>Supprimer</button>}
        <button className="btn-noir" disabled={!e.titre.trim()} onClick={enregistrer}>Enregistrer</button></>}>
      <div className="puces">
        {TYPES_EVT.map(([k, l, em, def]) => (
          <button key={k} className={'puce' + (e.type === k ? ' active' : '')} onClick={() => maj({ type: k, annuel: def.annuel, rappel: def.rappel, anneeConnue: k === 'anniv' })}>{em} {l}</button>
        ))}
      </div>
      <label className="champ"><span className="lbl">{e.type === 'anniv' ? 'Anniversaire de' : 'Titre'}</span>
        <input data-focus className="in" value={e.titre} placeholder={placeholder} onChange={(ev) => maj({ titre: ev.target.value })} /></label>
      <div className="deux-champs">
        <label className="champ"><span className="lbl">{e.type === 'papier' ? 'Expire le' : e.type === 'anniv' ? 'Date de naissance' : e.type === 'vacances' ? 'Du' : 'Le'}</span>
          <input className="in" type="date" value={e.date} onChange={(ev) => maj({ date: ev.target.value || aujourdhui() })} /></label>
        {e.type === 'vacances'
          ? <label className="champ"><span className="lbl">Au</span>
              <input className="in" type="date" value={e.fin || ''} min={e.date} onChange={(ev) => maj({ fin: ev.target.value })} /></label>
          : e.type !== 'anniv' && e.type !== 'papier' && <label className="champ"><span className="lbl">Heure</span>
              <input className="in" type="time" value={e.heure || ''} onChange={(ev) => maj({ heure: ev.target.value })} /></label>}
      </div>
      {e.type === 'anniv' && (
        <label className="case"><input type="checkbox" checked={Boolean(e.anneeConnue)} onChange={(ev) => maj({ anneeConnue: ev.target.checked })} /> Je connais l'année (pour afficher l'âge)</label>
      )}
      {e.type !== 'anniv' && (
        <label className="case"><input type="checkbox" checked={Boolean(e.annuel)} onChange={(ev) => maj({ annuel: ev.target.checked })} /> Revient chaque année</label>
      )}
      <span className="lbl">Pour</span>
      <div className="segment segment-large">
        <button aria-pressed={e.qui === 'tous' || !e.qui} onClick={() => maj({ qui: 'tous' })}>Les deux</button>
        {Object.entries(PERSONNES).map(([k, v]) => <button key={k} aria-pressed={e.qui === k} onClick={() => maj({ qui: k })}>{v}</button>)}
      </div>
      <label className="champ"><span className="lbl">Rappel</span>
        <select className="in" value={e.rappel ?? ty[3].rappel} onChange={(ev) => maj({ rappel: Number(ev.target.value) })}>
          {RAPPELS.map(([n, l]) => <option key={n} value={n}>{l}</option>)}
        </select></label>
      {!nouveau && (
        <a className="btn-blanc lien-appli" href={fichierIcs(e)} download={`${e.titre || 'evenement'}.ics`}>📲 Ajouter au calendrier du téléphone</a>
      )}
      {e.type === 'papier' && <p className="petit muet">Comptez large : un passeport ou une carte d'identité demande souvent plusieurs semaines de rendez-vous en mairie.</p>}
      <label className="champ"><span className="lbl">Notes</span>
        <textarea className="in zone" rows={2} value={e.notes || ''} placeholder={e.type === 'anniv' ? 'Idées de cadeau…' : 'Adresse, documents à prendre…'} onChange={(ev) => maj({ notes: ev.target.value })} /></label>
    </Feuille>
  );
}

const aVenirUn = (e, jour) => ({ le: jour, jours: ecart(aujourdhui(), jour), enCours: false });
const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Calendrier du mois : un point par événement, toucher un jour pour le voir. */
function Calendrier({ d, jour, setJour, filtre }) {
  const [mois, setMois] = useState(() => aujourdhui().slice(0, 7));
  const premier = depuisIso(mois + '-01');
  const decalage = (premier.getDay() + 6) % 7; // lundi = 0
  const nbJours = new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate();
  const parJour = joursDuMois({ ...d.evenements, ...soinsCommeEvts(d) }, mois);
  const ici = aujourdhui();
  const changer = (n) => { setMois(ajouter(mois + '-01', n, 'mois').slice(0, 7)); setJour(null); };
  const cases = [...Array(decalage).fill(null), ...Array.from({ length: nbJours }, (_, i) => `${mois}-${String(i + 1).padStart(2, '0')}`)];
  return (
    <section className="carte calendrier" aria-label="Calendrier du mois">
      <div className="titre-ligne">
        <button className="rond" aria-label="Mois précédent" onClick={() => changer(-1)}><Icone d={IC.gauche} /></button>
        <h2 className="mois-titre">{nomMois(premier.getMonth())} {premier.getFullYear()}</h2>
        <button className="rond" aria-label="Mois suivant" onClick={() => changer(1)}><Icone d={IC.droite} /></button>
      </div>
      <div className="grille-cal" role="grid">
        {JOURS_COURTS.map((j, i) => <span key={i} className="cal-entete" aria-hidden="true">{j}</span>)}
        {cases.map((iso, i) => {
          if (!iso) return <span key={'v' + i} />;
          const evts = Object.values(parJour[iso] || {}).filter((e) => filtre === 'tout' || e.type === filtre);
          return (
            <button key={iso} className={'cal-jour' + (iso === ici ? ' auj' : '') + (iso === jour ? ' choisi' : '') + (iso < ici ? ' passe' : '')}
              aria-label={`${dateLongue(iso)}${evts.length ? ` : ${evts.map((e) => e.titre).join(', ')}` : ''}`}
              aria-pressed={iso === jour} onClick={() => setJour(iso === jour ? null : iso)}>
              <span>{Number(iso.slice(8))}</span>
              <span className="cal-points">{evts.slice(0, 3).map((e, k) => <i key={k} className={'pt-' + e.type} />)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
