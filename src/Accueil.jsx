import { useState } from 'react';
import { aujourdhui, dateLongue } from './lib/dates.js';
import { aFaire, aVenir, compteurs, rappelsSoins, PERSONNES, tachesTriees, racheter, typeSoin } from './lib/home.js';
import { LigneTache, EditionTache } from './Taches.jsx';
import { LigneEvt, EditionEvt } from './Agenda.jsx';
import { Avatar, libelleSoin, etatSoin } from './Animaux.jsx';
import { vibrer } from './ui.jsx';

export default function Accueil({ d, ecrire, qui, ouvrir, montrer }) {
  const [tache, setTache] = useState(null);
  const [evt, setEvt] = useState(null);
  const ctx = { d, ecrire, montrer, qui };
  const ici = aujourdhui();
  const af = aFaire(d, ici);
  // Les miennes d'abord, puis celles des deux, puis celles de l'autre.
  const rang = (t) => (t.aQui === qui ? 0 : t.aQui === '' ? 1 : 2);
  const taches = [...af.taches].sort((a, b) => rang(a) - rang(b) || a.jours - b.jours);
  const prochaines = tachesTriees(d.taches, ici).filter((t) => t.jours > 0).slice(0, 3);
  const evts = aVenir(d.evenements, ici, 120).slice(0, 4);
  const c = compteurs(d.faits, ici.slice(0, 7));
  const animaux = Object.entries(d.animaux).sort(([, a], [, b]) => (a.ordre || 0) - (b.ordre || 0));
  const soins = rappelsSoins(d.soins, ici);
  const vide = !Object.keys(d.taches).length && !Object.keys(d.animaux).length && !Object.keys(d.evenements).length;

  if (vide) {
    return (
      <div className="cartes">
        <p className="muet large-ligne">{dateLongue(ici).replace(/^./, (x) => x.toUpperCase())}. Pour commencer :</p>
        <button className="carte grande-carte" onClick={() => ouvrir('taches')}>
          <span className="emoji-geant" aria-hidden="true">🧽</span><h2>Les tâches de la maison</h2>
          <span className="muet">Litière, draps, aspirateur… chacune revient toute seule, chacun son tour.</span>
        </button>
        <button className="carte grande-carte" onClick={() => ouvrir('animaux')}>
          <span className="emoji-geant" aria-hidden="true">🐈</span><h2>Le carnet de Willow et Ace</h2>
          <span className="muet">Vaccins, vermifuges, poids, croquettes à racheter.</span>
        </button>
        <button className="carte grande-carte large" onClick={() => ouvrir('agenda')}>
          <span className="emoji-geant" aria-hidden="true">🗓️</span><h2>L'agenda du foyer</h2>
          <span className="muet">Anniversaires, vacances, rendez-vous et papiers à renouveler.</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pile large">
      <p className="muet">{dateLongue(ici).replace(/^./, (x) => x.toUpperCase())}</p>
      <div className="cartes">
        <section className="carte grande-carte large accueil-taches" aria-label="À faire aujourd'hui">
          <div className="titre-ligne pleine">
            <span className="lbl">À faire aujourd'hui</span>
            <button className="lien" onClick={() => ouvrir('taches')}>Toutes les tâches</button>
          </div>
          {taches.length ? (
            <>
              <div className="chiffre">{taches.length}<span className="apres"> tâche{taches.length > 1 ? 's' : ''}{af.taches.some((t) => t.etat === 'retard') ? ' dont des retards' : ''}</span></div>
              <ul className="articles pleine">
                {taches.slice(0, 6).map((t) => <LigneTache key={t.id} t={t} ctx={ctx} onOuvrir={setTache} />)}
              </ul>
              {taches.length > 6 && <button className="lien" onClick={() => ouvrir('taches')}>Et {taches.length - 6} de plus</button>}
            </>
          ) : (
            <>
              <div className="chiffre">Tout est fait 🎉</div>
              {prochaines.length > 0 && <span className="muet">Ensuite : {prochaines.map((t) => t.nom).join(', ')}.</span>}
            </>
          )}
        </section>

        {animaux.length > 0 && (
          <section className="carte grande-carte" aria-label="Animaux">
            <div className="titre-ligne pleine">
              <span className="lbl">{animaux.map(([, a]) => a.nom).join(' et ')}</span>
              <button className="lien" onClick={() => ouvrir('animaux')}>Carnet</button>
            </div>
            <div className="mini-animaux">
              {animaux.map(([id, a]) => {
                const s = soins.find((x) => x.animal === id);
                return (
                  <div key={id} className="mini-animal">
                    <Avatar a={a} taille={44} />
                    <span className="pile serre">
                      <b>{a.nom}</b>
                      <span className="petit">{s ? <><span className={'echeance e-' + etatSoin(s)}>{s.nom || typeSoin(s.type)[1]}</span> {libelleSoin(s)}</> : <span className="muet">Rien de prévu</span>}</span>
                    </span>
                  </div>
                );
              })}
            </div>
            {af.stocks.map((s) => (
              <span key={s.id} className="alerte-stock">
                {s.etat === 'vide' ? `${s.nom} : sans doute fini` : `${s.nom} : encore ${s.jours} j environ`}
                <button className="puce petite-puce active" onClick={() => { vibrer(); const v = d.stocks[s.id]; ecrire({ [`stocks.${s.id}`]: racheter(v) }); montrer(`${s.nom} : racheté ✓`, () => ecrire({ [`stocks.${s.id}`]: v })); }}>Racheté</button>
              </span>
            ))}
          </section>
        )}

        <section className="carte grande-carte" aria-label="Agenda">
          <div className="titre-ligne pleine">
            <span className="lbl">Bientôt</span>
            <button className="lien" onClick={() => ouvrir('agenda')}>Agenda</button>
          </div>
          {evts.length
            ? <ul className="articles pleine">{evts.map((e) => <LigneEvt key={e.id} e={e} onOuvrir={setEvt} />)}</ul>
            : <span className="muet">Rien dans les 4 prochains mois.</span>}
        </section>

        <button className="carte grande-carte large compteur-mois" onClick={() => ouvrir('taches')}>
          <span className="lbl">Tâches faites ce mois-ci</span>
          <div className="duo">
            <span><span className="chiffre c-flo">{c.flo}</span><span className="muet"> {PERSONNES.flo}</span></span>
            <span><span className="chiffre c-laura">{c.laura}</span><span className="muet"> {PERSONNES.laura}</span></span>
          </div>
        </button>
      </div>

      {tache && <EditionTache id={tache} d={d} ecrire={ecrire} ctx={ctx} montrer={montrer} onFermer={() => setTache(null)} />}
      {evt && <EditionEvt init={evt} d={d} ecrire={ecrire} montrer={montrer} onFermer={() => setEvt(null)} />}
    </div>
  );
}
