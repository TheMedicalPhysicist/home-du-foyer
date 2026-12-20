import { useEffect, useRef, useState } from 'react';
import { useHome, DEMO } from './useHome.js';
import { appliquerTheme, choisirTheme, lireTheme, themeChoisi, THEME_DE } from './theme.js';
import { IC, Icone, vibrer } from './ui.jsx';
import { PERSONNES } from './lib/home.js';
import Accueil from './Accueil.jsx';
import Taches from './Taches.jsx';
import Animaux from './Animaux.jsx';
import Agenda from './Agenda.jsx';
import Notifications from './Notifications.jsx';

// Ordre de la barre du bas (Accueil au centre) ; sur ordinateur, Accueil passe en premier.
const ONGLETS = [
  ['taches', 'Tâches', IC.taches],
  ['animaux', 'Animaux', IC.chat],
  ['accueil', 'Accueil', IC.maison],
  ['agenda', 'Agenda', IC.agenda],
];
const ONGLETS_HAUT = ['accueil', 'taches', 'animaux', 'agenda'].map((k) => ONGLETS.find((o) => o[0] === k));
const THEMES = [['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre'], ['neon', 'Néon tropical'], ['radio', 'Radiothérapie'], ['dentiste', 'Cabinet dentaire'], ['chalet', 'Noël au chalet'], ['aventure', 'Aventure pixel']];
const AUTRES_APPLIS = [
  ['Budget du foyer', 'https://themedicalphysicist.github.io/budget-du-foyer/', '💶'],
  ['Repas et courses', 'https://themedicalphysicist.github.io/repas-et-courses/', '🧺'],
];

export default function App({ user, onLogout }) {
  const { donnees, etat, erreur, ecrire } = useHome(user);
  const [onglet, setOnglet] = useState(() => {
    // Raccourcis de l'icône (appui long) : ?onglet=taches, animaux ou agenda.
    const demande = new URLSearchParams(location.search).get('onglet');
    return ['accueil', 'taches', 'animaux', 'agenda'].includes(demande) ? demande : sessionStorage.getItem('home-onglet') || 'accueil';
  });
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(lireTheme());
  const uid = user?.uid || 'demo';
  const qui = donnees?.profils?.[uid] || (DEMO ? 'flo' : '');

  useEffect(() => { sessionStorage.setItem('home-onglet', onglet); window.scrollTo(0, 0); }, [onglet]);
  // Le thème suit le compte : choisi sur un appareil, retrouvé sur l'autre.
  const themeCompte = donnees?.themes?.[uid];
  useEffect(() => {
    if (themeCompte && themeCompte !== lireTheme()) { choisirTheme(themeCompte); setTheme(themeCompte); }
    else if (!themeCompte && qui && !themeChoisi()) { choisirTheme(THEME_DE[qui]); setTheme(THEME_DE[qui]); }
  }, [themeCompte, qui]);
  useEffect(() => { appliquerTheme(theme); }, [theme]);
  const minuteur = useRef();
  const montrer = (texte, action) => {
    clearTimeout(minuteur.current);
    setToast({ texte, action });
    minuteur.current = setTimeout(() => setToast(null), 5000);
  };

  if (donnees === undefined) return <Chargement />;

  const ouvrir = (k) => { setOnglet(k); setMenuOuvert(false); };
  const statut = erreur ? 'Problème de connexion' : etat.enAttente ? 'Enregistrement…' : etat.enLigne ? 'À jour sur vos deux téléphones' : 'Hors ligne : les changements partiront au retour du réseau';
  const pastille = erreur ? 'erreur' : etat.enAttente || !etat.enLigne ? 'enregistrement' : '';
  const ctx = { d: donnees, ecrire, qui, ouvrir, montrer };
  const salut = new Date().getHours() >= 18 || new Date().getHours() < 4 ? 'Bonsoir' : 'Bonjour';
  const titre = onglet === 'accueil' ? (qui ? `${salut} ${PERSONNES[qui]}` : salut) : ONGLETS.find((o) => o[0] === onglet)[1];

  return (
    <div className="appli">
      <div className="page">
        <header className="entete">
          <div className="pile serre">
            <div className="surtitre">
              Home du foyer
              <span className={'pastille ' + pastille} title={statut} aria-label={statut} role="status" />
            </div>
            <h1>{titre}</h1>
          </div>
          <button className="menu-haut" aria-label="Réglages" aria-expanded={menuOuvert} onClick={() => setMenuOuvert(true)}>
            <Icone d={IC.menu} taille={22} />
          </button>
          <nav className="segments" aria-label="Sections">
            {ONGLETS_HAUT.map(([k, label]) => (
              <button key={k} className={onglet === k ? 'actif' : ''} aria-current={onglet === k ? 'page' : undefined} onClick={() => ouvrir(k)}>{label}</button>
            ))}
            <button aria-label="Réglages" aria-expanded={menuOuvert} onClick={() => setMenuOuvert(true)}><Icone d={IC.menu} taille={18} /></button>
          </nav>
        </header>

        {DEMO && <p className="bandeau rappel" role="status">Aperçu : les données restent dans ce navigateur et ne sont pas partagées.</p>}
        {erreur && <p className="bandeau erreur" role="alert">{erreur}</p>}
        {!DEMO && !qui && (
          <div className="bandeau rappel" role="status">
            <span>Qui utilise ce compte ? Ça sert à savoir qui a fait quoi.</span>
            <span className="rappel-actions">
              {Object.entries(PERSONNES).map(([k, v]) => (
                <button key={k} className="btn-noir" onClick={() => ecrire({ [`profils.${uid}`]: k })}>Je suis {v}</button>
              ))}
            </span>
          </div>
        )}

        <main>
          {onglet === 'accueil' && <Accueil {...ctx} />}
          {onglet === 'taches' && <Taches {...ctx} />}
          {onglet === 'animaux' && <Animaux {...ctx} />}
          {onglet === 'agenda' && <Agenda {...ctx} />}
        </main>
      </div>

      <nav className="barre-bas" aria-label="Sections principales">
        {ONGLETS.slice(0, 2).map(([k, label, ic]) => <OngletBas key={k} k={k} label={label} ic={ic} actif={onglet === k} ouvrir={ouvrir} />)}
        <OngletBas k="accueil" label="Accueil" ic={IC.maison} actif={onglet === 'accueil'} ouvrir={ouvrir} centre />
        <OngletBas k="agenda" label="Agenda" ic={IC.agenda} actif={onglet === 'agenda'} ouvrir={ouvrir} />
        <button className="onglet-bas" aria-label="Plus : réglages et autres applis" aria-expanded={menuOuvert} onClick={() => { vibrer(); setMenuOuvert(true); }}>
          <Icone d={IC.menu} /><span className="nav-texte">Plus</span>
        </button>
      </nav>

      {menuOuvert && (
        <div className="feuille-fond" onClick={() => setMenuOuvert(false)}>
          <div className="feuille" role="dialog" aria-label="Réglages" onClick={(e) => e.stopPropagation()}>
            <div className="pile reglages-compte">
              <span className="lbl">Les autres applis du foyer</span>
              <div className="pile serre">
                {AUTRES_APPLIS.map(([nom, url, em]) => (
                  <a key={nom} className="btn-blanc lien-appli" href={url}><span aria-hidden="true">{em}</span> {nom}</a>
                ))}
              </div>
              <span className="lbl">Thème</span>
              <select className="in" value={theme} onChange={(e) => { setTheme(e.target.value); choisirTheme(e.target.value); ecrire({ [`themes.${uid}`]: e.target.value }); }}>
                {THEMES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <span className="lbl">Ce compte est celui de</span>
              <div className="segment">
                {Object.entries(PERSONNES).map(([k, v]) => (
                  <button key={k} aria-pressed={qui === k} onClick={() => ecrire({ [`profils.${uid}`]: k })}>{v}</button>
                ))}
              </div>
              {!DEMO && <Notifications d={donnees} ecrire={ecrire} user={user} qui={qui} montrer={montrer} />}
              <button className="btn-blanc" onClick={() => exporter(donnees)}>💾 Télécharger une sauvegarde</button>
              <span className="petit muet compte-mail">{DEMO ? 'Mode aperçu' : `Connecté : ${user?.email}`}</span>
              {!DEMO && <button className="btn-blanc" onClick={onLogout}>Se déconnecter</button>}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast.texte}</span>
          {toast.action && <button onClick={() => { toast.action(); setToast(null); }}>Annuler</button>}
        </div>
      )}
    </div>
  );
}

function OngletBas({ k, label, ic, actif, ouvrir, centre }) {
  return (
    <button className={'onglet-bas' + (centre ? ' centre' : '') + (actif ? ' actif' : '')} aria-current={actif ? 'page' : undefined} onClick={() => { vibrer(); ouvrir(k); }}>
      <Icone d={ic} /><span className="nav-texte">{label}</span>
    </button>
  );
}

export function Chargement() {
  return (
    <div className="chargement" role="status">
      <img src="./icone.svg" alt="" width="64" height="64" className="pulse" />
      <span>Chargement…</span>
    </div>
  );
}

/** Copie de toutes les données dans un fichier (sans les jetons de notification). */
function exporter(d) {
  const { notifs, ...reste } = d; // eslint-disable-line no-unused-vars
  const url = URL.createObjectURL(new Blob([JSON.stringify(reste, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `home-du-foyer-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
