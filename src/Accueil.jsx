import { useState } from 'react';
import { aujourdhui, dateLongue } from './lib/dates.js';
import { aFaire, aVenir, compteurs, rappelsSoins, PERSONNES, tachesTriees, racheter, typeSoin } from './lib/home.js';
import { LigneTache, EditionTache } from './Taches.jsx';
import { LigneEvt, EditionEvt } from './Agenda.jsx';
import { Avatar, libelleSoin, etatSoin } from './Animaux.jsx';
import { vibrer, useFete, Confettis } from './ui.jsx';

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
  const faitsJour = Object.values(d.faits).filter((f) => f.le === ici).length;
  const totalJour = faitsJour + taches.length;
  const fete = useFete(taches.length);
  const retards = af.taches.filter((t) => t.etat === 'retard').length;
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
      <ConseilInstallation />
      <div className="cartes">
        <section className="carte grande-carte large accueil-taches" aria-label="À faire aujourd'hui">
          <div className="titre-ligne pleine">
            <span className="lbl">À faire aujourd'hui</span>
            <button className="lien" onClick={() => ouvrir('taches')}>Toutes les tâches</button>
          </div>
          {taches.length ? (
            <>
              <div className="jour-resume">
                <Anneau fait={faitsJour} total={totalJour} />
                <span className="pile serre">
                  <span className="chiffre">{taches.length}<span className="apres"> à faire</span></span>
                  <span className="muet petit">{faitsJour ? `${faitsJour} déjà faite${faitsJour > 1 ? 's' : ''} aujourd'hui` : 'Glissez une tâche vers la droite pour la cocher'}{retards ? ` · ${retards} en retard` : ''}</span>
                </span>
              </div>
              <ul className="articles pleine">
                {taches.slice(0, 6).map((t) => <LigneTache key={t.id} t={t} ctx={ctx} onOuvrir={setTache} />)}
              </ul>
              {taches.length > 6 && <button className="lien" onClick={() => ouvrir('taches')}>Et {taches.length - 6} de plus</button>}
            </>
          ) : (
            <>
              <div className="jour-resume">
                <Anneau fait={faitsJour || 1} total={faitsJour || 1} />
                <span className="chiffre">Tout est fait 🎉</span>
              </div>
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
          <div className="titre-ligne pleine">
            <span className="lbl">Tâches faites ce mois-ci</span>
            <span className="petit muet">{c.flo + c.laura === 0 ? 'Le mois commence' : c.flo === c.laura ? 'Égalité parfaite 🤝' : `${PERSONNES[c.flo > c.laura ? 'flo' : 'laura']} mène de ${Math.abs(c.flo - c.laura)}`}</span>
          </div>
          <div className="duo pleine">
            <span className="chiffre c-flo">{c.flo}</span>
            <span className="partage-taches">
              <span className="fond-flo" style={{ flex: c.flo || (c.flo + c.laura ? 0 : 1) }} />
              <span className="fond-laura" style={{ flex: c.laura || (c.flo + c.laura ? 0 : 1) }} />
            </span>
            <span className="chiffre c-laura">{c.laura}</span>
          </div>
          <div className="titre-ligne pleine petit"><b className="c-flo">{PERSONNES.flo}</b><b className="c-laura">{PERSONNES.laura}</b></div>
        </button>
      </div>

      {fete && <Confettis />}
      {tache && <EditionTache id={tache} d={d} ecrire={ecrire} ctx={ctx} montrer={montrer} onFermer={() => setTache(null)} />}
      {evt && <EditionEvt init={evt} d={d} ecrire={ecrire} montrer={montrer} onFermer={() => setEvt(null)} />}
    </div>
  );
}

/** Anneau de progression du jour. */
function Anneau({ fait, total }) {
  const r = 26, c = 2 * Math.PI * r;
  const pct = total ? fait / total : 0;
  return (
    <span className="anneau-jour" role="img" aria-label={`${fait} sur ${total} faites aujourd'hui`}>
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--gris)" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--vert)" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 32 32)" style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <span>{Math.round(pct * 100)}%</span>
    </span>
  );
}

/** Sur iPhone, dans Safari : rappel d'ajouter l'appli à l'écran d'accueil (notifications, plein écran). */
function ConseilInstallation() {
  const [vu, setVu] = useState(() => localStorage.getItem('home-conseil-install') === '1');
  const iphone = /iphone|ipad/i.test(navigator.userAgent);
  const installee = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
  if (vu || !iphone || installee) return null;
  return (
    <div className="bandeau rappel" role="note">
      <span>📲 Pour l'avoir comme une vraie appli (et recevoir les rappels), touchez <b>Partager</b> puis <b>Sur l'écran d'accueil</b>.</span>
      <button className="lien" onClick={() => { localStorage.setItem('home-conseil-install', '1'); setVu(true); }}>Compris</button>
    </div>
  );
}
