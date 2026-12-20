import { useState } from 'react';
import { SUPPR, nouvelId, ajouterAuxCourses } from './useHome.js';
import { aujourdhui, quand, dateCourte, age } from './lib/dates.js';
import { telVeto, TYPES_SOINS, typeSoin, prochainPropose, rappelsSoins, peseesDe, etatStock, racheter } from './lib/home.js';
import { IC, Icone, Feuille, vibrer } from './ui.jsx';
import { photoReduite } from './actions.js';

const COULEURS = ['#8B6B4E', '#2E2E36', '#E0A15A', '#9AA3B5', '#F2E8DA', '#C9733E'];

export function Avatar({ a, taille = 56 }) {
  return a?.photo
    ? <img className="avatar" src={a.photo} alt="" width={taille} height={taille} />
    : <span className="avatar" style={{ width: taille, height: taille, background: a?.couleur || '#9AA3B5', fontSize: taille * 0.5 }} aria-hidden="true">🐈</span>;
}

export function libelleSoin(s) {
  if (s.jours < 0) return `en retard de ${-s.jours} j`;
  if (s.jours === 0) return "aujourd'hui";
  return quand(s.prochain);
}
export const etatSoin = (s) => (s.jours < 0 ? 'retard' : s.jours <= 7 ? 'jour' : 'plus-tard');

export default function Animaux({ d, ecrire, montrer, qui }) {
  const [fiche, setFiche] = useState(null); // id d'animal ou 'nouveau'
  const [soin, setSoin] = useState(null); // { animal } ou { id }
  const [pesee, setPesee] = useState(null); // id d'animal
  const [stock, setStock] = useState(null); // id ou 'nouveau'
  const animaux = Object.entries(d.animaux).sort(([, a], [, b]) => (a.ordre || 0) - (b.ordre || 0) || a.nom.localeCompare(b.nom, 'fr'));
  const rappels = rappelsSoins(d.soins);
  const stocks = Object.entries(d.stocks).map(([id, s]) => ({ id, ...s, ...etatStock(s) })).sort((a, b) => a.jours - b.jours);

  const ajouterWillowEtAce = () => {
    ecrire({
      [`animaux.${nouvelId()}`]: { nom: 'Willow', couleur: COULEURS[0], ordre: 1 },
      [`animaux.${nouvelId()}`]: { nom: 'Ace', couleur: COULEURS[1], ordre: 2 },
    });
  };
  const auxCourses = (s) => {
    vibrer();
    // Sans attendre le serveur : hors ligne, l'ajout part au retour du réseau.
    ajouterAuxCourses(s.nom, qui).catch(() => montrer("Impossible d'ajouter à la liste de courses pour le moment."));
    montrer(`${s.nom} ajouté à la liste de courses ✓`);
  };
  const rachete = (s) => {
    vibrer();
    const avant = d.stocks[s.id];
    ecrire({ [`stocks.${s.id}`]: racheter(avant) });
    montrer(`${s.nom} : racheté aujourd'hui ✓`, () => ecrire({ [`stocks.${s.id}`]: avant }));
  };

  return (
    <div className="pile large">
      {animaux.length === 0 && (
        <div className="carte vide">
          <span className="grand-emoji" aria-hidden="true">🐾</span>
          <b>Le carnet des chats est vide</b>
          <p className="muet">Ajoutez Willow et Ace, puis leurs vaccins, vermifuges et visites chez le vétérinaire. L'appli vous rappelle le prochain soin.</p>
          <button className="btn-noir" onClick={ajouterWillowEtAce}>Ajouter Willow et Ace</button>
          <button className="lien" onClick={() => setFiche('nouveau')}>Ajouter un autre animal</button>
        </div>
      )}

      <div className="cartes">
        {animaux.map(([id, a]) => {
          const siens = rappels.filter((s) => s.animal === id);
          const poids = peseesDe(d.pesees, id);
          const dernier = poids.at(-1);
          const avant = poids.at(-2);
          return (
            <section key={id} className="carte animal" aria-label={a.nom}>
              <button className="animal-tete" onClick={() => setFiche(id)}>
                <Avatar a={a} taille={64} />
                <span className="pile serre">
                  <h2>{a.nom}</h2>
                  <span className="petit muet">{[a.naissance && age(a.naissance), a.race].filter(Boolean).join(' · ') || 'Toucher pour compléter la fiche'}</span>
                </span>
              </button>
              <button className="poids" onClick={() => setPesee(id)}>
                <Icone d={IC.balance} taille={18} />
                {dernier
                  ? <span><b>{String(dernier.kg).replace('.', ',')} kg</b> <span className="muet petit">le {dateCourte(dernier.le)}{avant ? ` (${dernier.kg >= avant.kg ? '+' : ''}${(dernier.kg - avant.kg).toFixed(1).replace('.', ',')})` : ''}</span></span>
                  : <span className="muet">Ajouter une pesée</span>}
                {poids.length > 1 && <MiniCourbe valeurs={poids.slice(-8).map((x) => x.kg)} />}
              </button>
              {siens.length > 0 ? (
                <ul className="articles soins">
                  {siens.map((s) => {
                    const ty = typeSoin(s.type);
                    return (
                      <li key={s.id} className="article">
                        <button className="article-txt" onClick={() => setSoin({ id: s.id })}>
                          <span className="article-nom"><span aria-hidden="true">{ty[2]}</span> {s.nom || ty[1]}</span>
                          <span className="article-sous"><span className={'echeance e-' + etatSoin(s)}>{libelleSoin(s)}</span> · fait le {dateCourte(s.le, true)}</span>
                        </button>
                        <button className="puce petite-puce" onClick={() => setSoin({ animal: id, type: s.type, nom: s.nom })}>Fait</button>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="muet petit">Aucun soin à suivre pour l'instant.</p>}
              <div className="actions-animal">
                <button className="ajout" onClick={() => setSoin({ animal: id })}>+ Soin ou visite</button>
                {telVeto(a.veto) && <a className="ajout lien-tel" href={`tel:${telVeto(a.veto)}`}>📞 Appeler le véto</a>}
              </div>
            </section>
          );
        })}
      </div>
      {animaux.length > 0 && <button className="lien" onClick={() => setFiche('nouveau')}>Ajouter un animal</button>}

      <section className="carte" aria-label="Stocks">
        <div className="titre-ligne">
          <h2>Croquettes et litière</h2>
          <button className="ajout" onClick={() => setStock('nouveau')}>+ Stock</button>
        </div>
        {stocks.length === 0 && (
          <div className="pile">
            <p className="muet petit">Indiquez quand vous avez acheté un sac et combien de temps il dure : l'appli prévient avant d'en manquer, et la durée s'ajuste toute seule à chaque rachat.</p>
            <div className="puces">
              {[['Croquettes', 30], ['Litière', 21], ['Pâtées', 14]].map(([nom, duree]) => (
                <button key={nom} className="puce" onClick={() => ecrire({ [`stocks.${nouvelId()}`]: { nom, achatLe: aujourdhui(), duree, alerte: 7 } })}>+ {nom}</button>
              ))}
            </div>
          </div>
        )}
        <ul className="articles">
          {stocks.map((s) => (
            <li key={s.id} className={'article stock s-' + s.etat}>
              <button className="article-txt" onClick={() => setStock(s.id)}>
                <span className="article-nom">{s.nom}</span>
                <span className="jauge-stock"><span style={{ width: `${Math.round(s.pct * 100)}%` }} /></span>
                <span className="article-sous">
                  {s.etat === 'vide' ? `Sans doute fini depuis ${-s.jours} j` : s.jours === 0 ? 'Fini aujourd\'hui' : `Encore ${s.jours} j environ`} · fin vers le {dateCourte(s.fin)}
                </span>
              </button>
              {s.etat !== 'ok' && <button className="puce petite-puce" aria-label={`Ajouter ${s.nom} à la liste de courses`} onClick={() => auxCourses(s)}>🛒</button>}
              <button className={'puce petite-puce' + (s.etat !== 'ok' ? ' active' : '')} onClick={() => rachete(s)}>Racheté</button>
            </li>
          ))}
        </ul>
      </section>

      {fiche && <FicheAnimal id={fiche} d={d} ecrire={ecrire} montrer={montrer} onFermer={() => setFiche(null)} />}
      {soin && <EditionSoin init={soin} d={d} ecrire={ecrire} montrer={montrer} onFermer={() => setSoin(null)} />}
      {pesee && <Pesees animal={pesee} d={d} ecrire={ecrire} onFermer={() => setPesee(null)} />}
      {stock && <EditionStock id={stock} d={d} ecrire={ecrire} montrer={montrer} onFermer={() => setStock(null)} />}
    </div>
  );
}

function FicheAnimal({ id, d, ecrire, montrer, onFermer }) {
  const nouveau = id === 'nouveau';
  const [a, setA] = useState(() => (nouveau ? { nom: '', couleur: COULEURS[2], ordre: Object.keys(d.animaux).length + 1 } : { ...d.animaux[id] }));
  const maj = (champ, v) => { setA({ ...a, [champ]: v === SUPPR ? undefined : v }); if (!nouveau) ecrire({ [`animaux.${id}.${champ}`]: v }); };
  const choisirPhoto = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { maj('photo', await photoReduite(f)); } catch (err) { montrer(err.message); }
  };
  const historique = nouveau ? [] : Object.entries(d.soins).filter(([, s]) => s.animal === id).sort(([, x], [, y]) => y.le.localeCompare(x.le));
  const supprimer = () => {
    if (!window.confirm(`Supprimer ${a.nom} et tout son carnet ?`)) return;
    const soins = Object.entries(d.soins).filter(([, s]) => s.animal === id).map(([k]) => `soins.${k}`);
    const pesees = Object.entries(d.pesees).filter(([, p]) => p.animal === id).map(([k]) => `pesees.${k}`);
    ecrire(Object.fromEntries([`animaux.${id}`, ...soins, ...pesees].map((k) => [k, SUPPR])));
    onFermer();
  };
  return (
    <Feuille titre={nouveau ? 'Nouvel animal' : a.nom} onFermer={onFermer}
      pied={nouveau
        ? <><button className="lien" onClick={onFermer}>Annuler</button><button className="btn-noir" disabled={!a.nom.trim()} onClick={() => { ecrire({ [`animaux.${nouvelId()}`]: { ...a, nom: a.nom.trim() } }); onFermer(); }}>Ajouter</button></>
        : <><button className="lien rouge" onClick={supprimer}>Supprimer</button><button className="btn-noir" onClick={onFermer}>OK</button></>}>
      <div className="animal-photo">
        <Avatar a={a} taille={88} />
        <div className="pile serre">
          <label className="btn-blanc fichier">Choisir une photo<input type="file" accept="image/*" onChange={choisirPhoto} hidden /></label>
          {a.photo && <button className="lien rouge" onClick={() => maj('photo', SUPPR)}>Retirer la photo</button>}
          {!a.photo && (
            <div className="puces" aria-label="Couleur">
              {COULEURS.map((c) => <button key={c} className={'pastille-couleur' + (a.couleur === c ? ' active' : '')} style={{ background: c }} aria-label={`Couleur ${c}`} onClick={() => maj('couleur', c)} />)}
            </div>
          )}
        </div>
      </div>
      <label className="champ"><span className="lbl">Nom</span>
        <input data-focus={nouveau ? '' : undefined} className="in" value={a.nom} onChange={(e) => maj('nom', e.target.value)} /></label>
      <div className="deux-champs">
        <label className="champ"><span className="lbl">Né(e) le</span>
          <input className="in" type="date" value={a.naissance || ''} onChange={(e) => maj('naissance', e.target.value || SUPPR)} /></label>
        <label className="champ"><span className="lbl">Race, robe</span>
          <input className="in" value={a.race || ''} placeholder="ex. Européen tigré" onChange={(e) => maj('race', e.target.value)} /></label>
      </div>
      <label className="champ"><span className="lbl">Numéro de puce (identification)</span>
        <input className="in" inputMode="numeric" value={a.puce || ''} placeholder="250…" onChange={(e) => maj('puce', e.target.value)} /></label>
      <label className="champ"><span className="lbl">Vétérinaire (nom, téléphone)</span>
        <input className="in" value={a.veto || ''} onChange={(e) => maj('veto', e.target.value)} /></label>
      <label className="champ"><span className="lbl">Notes (allergies, traitement, assurance…)</span>
        <textarea className="in zone" rows={3} value={a.notes || ''} onChange={(e) => maj('notes', e.target.value)} /></label>
      {!nouveau && <button className="btn-blanc" onClick={() => partagerFiche(a, id, d, montrer)}>📤 Partager la fiche (gardien, véto)</button>}
      {historique.length > 0 && (
        <div className="pile serre">
          <span className="lbl">Carnet de santé</span>
          <ul className="articles">
            {historique.map(([sid, s]) => (
              <li key={sid} className="article">
                <span className="article-txt">
                  <span className="article-nom">{typeSoin(s.type)[2]} {s.nom || typeSoin(s.type)[1]}</span>
                  <span className="article-sous">{dateCourte(s.le, true)}{s.notes ? ` · ${s.notes}` : ''}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Feuille>
  );
}

function EditionSoin({ init, d, ecrire, montrer, onFermer }) {
  const existant = init.id ? d.soins[init.id] : null;
  const animaux = Object.entries(d.animaux);
  const [s, setS] = useState(() => existant ? { ...existant } : (() => {
    const type = init.type || 'vermifuge';
    const le = aujourdhui();
    return { animal: init.animal || animaux[0]?.[0], type, nom: init.nom || '', le, prochain: prochainPropose(type, le), notes: '' };
  })());
  const [tous, setTous] = useState(false);
  const maj = (champs) => setS({ ...s, ...champs });
  const ty = typeSoin(s.type);
  const enregistrer = () => {
    const propre = { ...s, nom: s.nom.trim() };
    if (!propre.prochain) delete propre.prochain;
    if (existant) ecrire({ [`soins.${init.id}`]: propre });
    else {
      const cibles = tous ? animaux.map(([k]) => k) : [s.animal];
      ecrire(Object.fromEntries(cibles.map((a) => [`soins.${nouvelId()}${a}`, { ...propre, animal: a }])));
      montrer(`${propre.nom || ty[1]} noté${cibles.length > 1 ? ' pour les deux' : ''} ✓`);
    }
    onFermer();
  };
  const supprimer = () => { ecrire({ [`soins.${init.id}`]: SUPPR }); onFermer(); montrer('Soin supprimé.', () => ecrire({ [`soins.${init.id}`]: existant })); };
  return (
    <Feuille titre={existant ? 'Soin' : 'Noter un soin'} onFermer={onFermer}
      pied={<>{existant ? <button className="lien rouge" onClick={supprimer}>Supprimer</button> : <button className="lien" onClick={onFermer}>Annuler</button>}<button className="btn-noir" onClick={enregistrer}>Enregistrer</button></>}>
      {!existant && animaux.length > 1 && (
        <div className="segment segment-large">
          {animaux.map(([k, a]) => <button key={k} aria-pressed={!tous && s.animal === k} onClick={() => { setTous(false); maj({ animal: k }); }}>{a.nom}</button>)}
          <button aria-pressed={tous} onClick={() => setTous(true)}>Les deux</button>
        </div>
      )}
      <div className="puces">
        {TYPES_SOINS.map(([k, l, em]) => (
          <button key={k} className={'puce' + (s.type === k ? ' active' : '')} onClick={() => maj({ type: k, prochain: prochainPropose(k, s.le) })}>{em} {l}</button>
        ))}
      </div>
      <label className="champ"><span className="lbl">{s.type === 'vaccin' ? 'Vaccin (ex. Typhus-coryza, Leucose, Rage)' : s.type === 'veto' ? 'Motif de la visite' : 'Produit ou détail (facultatif)'}</span>
        <input className="in" value={s.nom} onChange={(e) => maj({ nom: e.target.value })} /></label>
      <div className="deux-champs">
        <label className="champ"><span className="lbl">Fait le</span>
          <input className="in" type="date" value={s.le} onChange={(e) => { const le = e.target.value || aujourdhui(); maj({ le, prochain: existant ? s.prochain : prochainPropose(s.type, le) }); }} /></label>
        <label className="champ"><span className="lbl">Prochain le</span>
          <input className="in" type="date" value={s.prochain || ''} onChange={(e) => maj({ prochain: e.target.value })} /></label>
      </div>
      {ty[3] && <p className="petit muet">Rythme habituel : {ty[3].n} {ty[3].u === 'an' ? 'an' : ty[3].u}. Demandez au vétérinaire si besoin.</p>}
      <label className="champ"><span className="lbl">Notes</span>
        <textarea className="in zone" rows={2} value={s.notes || ''} placeholder="Prix, réaction, conseil du véto…" onChange={(e) => maj({ notes: e.target.value })} /></label>
    </Feuille>
  );
}

function Pesees({ animal, d, ecrire, onFermer }) {
  const a = d.animaux[animal];
  const liste = peseesDe(d.pesees, animal);
  const [kg, setKg] = useState('');
  const [le, setLe] = useState(aujourdhui());
  const valeur = Number(kg.replace(',', '.'));
  const ajouter = () => { if (!(valeur > 0 && valeur < 30)) return; ecrire({ [`pesees.${nouvelId()}`]: { animal, le, kg: Math.round(valeur * 100) / 100 } }); setKg(''); };
  const max = Math.max(...liste.map((p) => p.kg), 1);
  const min = Math.min(...liste.map((p) => p.kg), max);
  return (
    <Feuille titre={`Poids de ${a?.nom}`} onFermer={onFermer} pied={<button className="btn-noir" onClick={onFermer}>Terminé</button>}>
      <form className="ligne-ajout" onSubmit={(e) => { e.preventDefault(); ajouter(); }}>
        <input data-focus className="in" inputMode="decimal" placeholder="Poids en kg (ex. 4,2)" value={kg} onChange={(e) => setKg(e.target.value)} />
        <input className="in court" type="date" value={le} onChange={(e) => setLe(e.target.value || aujourdhui())} aria-label="Date" />
        <button className="btn-noir" type="submit" disabled={!(valeur > 0)}>Ajouter</button>
      </form>
      {liste.length > 1 && (
        <svg className="courbe-poids" viewBox="0 0 300 80" role="img" aria-label="Évolution du poids">
          <polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
            points={liste.map((p, i) => `${10 + (i * 280) / (liste.length - 1)},${70 - ((p.kg - min) / Math.max(0.1, max - min)) * 60}`).join(' ')} />
        </svg>
      )}
      <ul className="articles">
        {[...liste].reverse().map((p) => (
          <li key={p.id} className="article">
            <span className="article-txt"><span className="article-nom">{String(p.kg).replace('.', ',')} kg</span><span className="article-sous">{dateCourte(p.le, true)}</span></span>
            <button className="rond discret" aria-label="Supprimer cette pesée" onClick={() => ecrire({ [`pesees.${p.id}`]: SUPPR })}><Icone d={IC.poubelle} taille={18} /></button>
          </li>
        ))}
      </ul>
    </Feuille>
  );
}

function EditionStock({ id, d, ecrire, montrer, onFermer }) {
  const nouveau = id === 'nouveau';
  const [s, setS] = useState(() => (nouveau ? { nom: '', achatLe: aujourdhui(), duree: 30, alerte: 7 } : { ...d.stocks[id] }));
  const maj = (champ, v) => { setS({ ...s, [champ]: v }); if (!nouveau) ecrire({ [`stocks.${id}.${champ}`]: v }); };
  return (
    <Feuille titre={nouveau ? 'Nouveau stock' : s.nom} onFermer={onFermer}
      pied={nouveau
        ? <><button className="lien" onClick={onFermer}>Annuler</button><button className="btn-noir" disabled={!s.nom.trim()} onClick={() => { ecrire({ [`stocks.${nouvelId()}`]: { ...s, nom: s.nom.trim() } }); onFermer(); }}>Ajouter</button></>
        : <><button className="lien rouge" onClick={() => { const v = d.stocks[id]; ecrire({ [`stocks.${id}`]: SUPPR }); onFermer(); montrer(`${v.nom} supprimé.`, () => ecrire({ [`stocks.${id}`]: v })); }}>Supprimer</button><button className="btn-noir" onClick={onFermer}>OK</button></>}>
      <label className="champ"><span className="lbl">Quoi</span>
        <input data-focus={nouveau ? '' : undefined} className="in" value={s.nom} placeholder="ex. Croquettes Willow" onChange={(e) => maj('nom', e.target.value)} /></label>
      <label className="champ"><span className="lbl">Acheté ou ouvert le</span>
        <input className="in" type="date" value={s.achatLe} onChange={(e) => maj('achatLe', e.target.value || aujourdhui())} /></label>
      <div className="deux-champs">
        <label className="champ"><span className="lbl">Dure environ (jours)</span>
          <input className="in" type="number" min="1" max="365" value={s.duree} onChange={(e) => maj('duree', Math.max(1, Number(e.target.value) || 1))} /></label>
        <label className="champ"><span className="lbl">Prévenir (jours avant)</span>
          <input className="in" type="number" min="0" max="60" value={s.alerte ?? 7} onChange={(e) => maj('alerte', Math.max(0, Number(e.target.value) || 0))} /></label>
      </div>
      {s.durees?.length > 0 && <p className="petit muet">Durées réelles des derniers sacs : {s.durees.join(', ')} jours. La durée suit leur moyenne.</p>}
    </Feuille>
  );
}

/** Fiche texte à envoyer à un gardien ou au véto : identité, véto, prochains soins, notes. */
export function texteFiche(a, id, d) {
  const lignes = [`🐈 ${a.nom}`];
  if (a.naissance) lignes.push(`Âge : ${age(a.naissance)} (né(e) le ${dateCourte(a.naissance, true)})`);
  if (a.race) lignes.push(`Race, robe : ${a.race}`);
  if (a.puce) lignes.push(`Puce : ${a.puce}`);
  const poids = peseesDe(d.pesees, id).at(-1);
  if (poids) lignes.push(`Poids : ${String(poids.kg).replace('.', ',')} kg (${dateCourte(poids.le, true)})`);
  if (a.veto) lignes.push(`Vétérinaire : ${a.veto}`);
  const soins = rappelsSoins(d.soins).filter((s) => s.animal === id);
  if (soins.length) {
    lignes.push('', 'Prochains soins :');
    for (const s of soins) lignes.push(`- ${s.nom || typeSoin(s.type)[1]} : ${dateCourte(s.prochain, true)}`);
  }
  if (a.notes) lignes.push('', `Notes : ${a.notes}`);
  return lignes.join('\n');
}

async function partagerFiche(a, id, d, montrer) {
  const texte = texteFiche(a, id, d);
  try {
    if (navigator.share) await navigator.share({ title: `Fiche de ${a.nom}`, text: texte });
    else { await navigator.clipboard.writeText(texte); montrer('Fiche copiée : collez-la dans un message.'); }
  } catch (e) { if (e?.name !== 'AbortError') montrer('Partage impossible ici.'); }
}

function MiniCourbe({ valeurs }) {
  const max = Math.max(...valeurs), min = Math.min(...valeurs);
  const pts = valeurs.map((v, i) => `${2 + (i * 56) / (valeurs.length - 1)},${18 - ((v - min) / Math.max(0.1, max - min)) * 14}`).join(' ');
  return (
    <svg className="mini-courbe" viewBox="0 0 60 20" width="60" height="20" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

