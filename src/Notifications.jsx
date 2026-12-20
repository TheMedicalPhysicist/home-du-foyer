import { useState } from 'react';
import { SUPPR } from './useHome.js';

/* Notifications sur ce téléphone (Firebase Cloud Messaging) : un récapitulatif chaque matin,
   envoyé par la tâche GitHub « Notifications » (scripts/notifications.mjs). */
const hacher = (t) => 'd' + Array.from(t).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);

export default function Notifications({ d, ecrire, user, qui, montrer }) {
  const [cle, setCle] = useState(() => localStorage.getItem('home-notifs') || '');
  const [occupe, setOccupe] = useState(false);
  const actif = Boolean(cle && d.notifs?.appareils?.[cle]);
  const activer = async () => {
    setOccupe(true);
    try {
      const iphone = /iphone|ipad/i.test(navigator.userAgent);
      if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error(iphone
          ? "Sur iPhone, ajoutez d'abord l'appli à l'écran d'accueil (bouton Partager, puis « Sur l'écran d'accueil »), puis ouvrez-la depuis son icône et réessayez."
          : 'Ce navigateur ne permet pas les notifications.');
      }
      if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications refusées. Autorisez-les dans les réglages du navigateur pour ce site.');
      const reg = await navigator.serviceWorker.ready;
      const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
      if (!(await isSupported())) throw new Error('Ce navigateur ne permet pas les notifications.');
      const { app } = await import('./firebase.js');
      const jeton = await getToken(getMessaging(app), { serviceWorkerRegistration: reg });
      const h = hacher(jeton);
      ecrire({ [`notifs.appareils.${h}`]: { jeton, uid: user?.uid || '', qui: qui || '', le: new Date().toISOString(), appareil: iphone ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Ordinateur' } });
      localStorage.setItem('home-notifs', h);
      setCle(h);
      reg.showNotification('Home du foyer', { body: 'Les notifications sont activées sur cet appareil.', icon: 'icone-192.png' });
    } catch (err) { montrer(err.message || "Impossible d'activer les notifications."); }
    setOccupe(false);
  };
  const desactiver = () => {
    ecrire({ [`notifs.appareils.${cle}`]: SUPPR });
    localStorage.removeItem('home-notifs');
    setCle('');
  };
  return (
    <div className="pile serre">
      <span className="lbl">Notifications</span>
      {actif
        ? <span className="titre-ligne"><span className="petit">Activées sur cet appareil</span><button className="lien" onClick={desactiver}>Désactiver</button></span>
        : <button className="btn-blanc" onClick={activer} disabled={occupe}>{occupe ? 'Activation…' : 'Activer sur cet appareil'}</button>}
      <span className="petit muet">Chaque matin : vos tâches du jour, les soins des chats, les croquettes à racheter et les rappels de l'agenda.</span>
    </div>
  );
}
