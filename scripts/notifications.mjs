// Récapitulatif du matin sur les téléphones du foyer (Firebase Cloud Messaging) :
// tâches du jour de chacun, soins des chats, stocks à racheter et rappels de l'agenda.
// Une notification par appareil, au plus une par jour. Secret GitHub : FIREBASE_SA.
import { aFaire, typeSoin, ageFete, PERSONNES } from '../src/lib/home.js';

const liste = (noms, max = 3) => (noms.length <= max ? noms.join(', ') : `${noms.slice(0, max).join(', ')} et ${noms.length - max} de plus`);

/** Texte de la notification pour une personne ('flo', 'laura' ou '' si inconnue), ou null s'il n'y a rien. */
export function recapitulatif(d, qui, ref) {
  const af = aFaire(d, ref);
  const lignes = [];
  const miennes = af.taches.filter((t) => !qui || t.aQui === qui || t.aQui === '');
  if (miennes.length) lignes.push(`🧽 ${liste(miennes.map((t) => t.nom))}`);
  const soins = af.soins.filter((s) => s.jours <= 1);
  if (soins.length) lignes.push(`🐈 ${liste(soins.map((s) => `${s.nomAnimal} : ${(s.nom || typeSoin(s.type)[1]).toLowerCase()}${s.jours < 0 ? ' (en retard)' : s.jours === 1 ? ' demain' : ''}`))}`);
  if (af.stocks.length) lignes.push(`🛒 ${liste(af.stocks.map((s) => (s.etat === 'vide' ? `${s.nom} à racheter` : `${s.nom} : encore ${s.jours} j`)))}`);
  // Rappels de l'agenda : le jour où le rappel tombe, la veille et le jour J (pas tous les jours).
  const rappels = af.rappels.filter((e) => !(qui && e.qui && e.qui !== 'tous' && e.qui !== qui) || e.type === 'anniv')
    .filter((e) => !e.enCours && (e.jours <= 1 || e.jours === (e.rappel ?? 0)));
  if (rappels.length) {
    lignes.push(`🗓️ ${liste(rappels.map((e) => {
      const n = ageFete(e, ref);
      const q = e.jours === 0 ? "aujourd'hui" : e.jours === 1 ? 'demain' : `dans ${e.jours} j`;
      return e.type === 'papier' ? `${e.titre} expire ${q}` : `${e.titre}${n ? ` (${n} ans)` : ''} ${q}`;
    }))}`);
  }
  if (!lignes.length) return null;
  const titre = miennes.length ? `${miennes.length} tâche${miennes.length > 1 ? 's' : ''} aujourd'hui${qui ? ` pour ${PERSONNES[qui]}` : ''}` : 'Home du foyer';
  return { title: titre, body: lignes.join('\n'), tag: 'recap' };
}

async function principal() {
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
  const { getMessaging } = await import('firebase-admin/messaging');
  initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) });
  const ref = getFirestore().doc('home/principal');
  const snap = await ref.get();
  if (!snap.exists) return console.log('Aucune donnée.');
  const d = snap.data();
  const appareils = Object.entries(d.notifs?.appareils || {});
  if (!appareils.length) return console.log('Aucun appareil inscrit aux notifications.');
  const paris = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); // AAAA-MM-JJ
  const test = process.env.TEST === 'oui';
  if (!test && d.notifs?.dernier === paris) return console.log('Déjà envoyé aujourd\'hui.');
  const maj = {};
  let ok = 0;
  for (const [cle, a] of appareils) {
    const n = test ? { title: 'Home du foyer', body: 'Test : les notifications fonctionnent sur cet appareil.', tag: 'test' } : recapitulatif(d, a.qui || '', paris);
    if (!n) continue;
    try {
      await getMessaging().send({ token: a.jeton, data: { ...n, url: './' }, webpush: { headers: { Urgency: 'high' } } });
      ok += 1;
    } catch (e) {
      if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(e.code || '')) maj[`notifs.appareils.${cle}`] = FieldValue.delete();
      else console.log('Échec pour un appareil :', e.code || e.message);
    }
  }
  if (!test) maj['notifs.dernier'] = paris;
  await ref.update(maj);
  console.log(`${ok} notification(s) envoyée(s) sur ${appareils.length} appareil(s).`);
}

if (import.meta.url === `file://${process.argv[1]}`) principal().catch((e) => { console.error('Échec :', e.message); process.exit(1); });
