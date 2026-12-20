import { describe, it, expect } from 'vitest';
import { ajouter, ecart, quand, age } from './dates.js';
import { parMois, prochaine, aQui, etatTache, tachesTriees, compteurs, rappelsSoins, prochainPropose, etatStock, racheter, occurrence, ageFete, aVenir, aFaire, passes } from './home.js';

describe('dates', () => {
  it('ajoute jours, semaines, mois et années', () => {
    expect(ajouter('2026-12-30', 3)).toBe('2027-01-02');
    expect(ajouter('2026-12-20', 2, 'semaine')).toBe('2027-01-03');
    expect(ajouter('2027-01-31', 1, 'mois')).toBe('2027-02-28');
    expect(ajouter('2028-02-29', 1, 'an')).toBe('2029-02-28');
  });
  it('écart et « quand »', () => {
    expect(ecart('2026-12-20', '2027-01-01')).toBe(12);
    expect(quand('2026-12-21', '2026-12-20')).toBe('demain');
    expect(quand('2026-12-17', '2026-12-20')).toBe('il y a 3 jours');
    expect(quand('2027-01-03', '2026-12-20')).toBe('dans 2 sem.');
  });
  it('âge', () => {
    expect(age('2023-05-10', '2026-12-20')).toBe('3 ans et 7 mois');
    expect(age('2026-10-25', '2026-12-20')).toBe('1 mois');
  });
});

describe('tâches', () => {
  const t = { nom: 'Litière', freq: { n: 1, u: 'jour' }, qui: 'tour', derniere: '2026-12-18', dernierPar: 'flo' };
  it('revient après sa fréquence', () => {
    expect(prochaine(t)).toBe('2026-12-19');
    expect(etatTache(t, '2026-12-20')).toEqual({ jours: -1, etat: 'retard' });
    expect(prochaine({ freq: { n: 1, u: 'semaine' }, debut: '2026-12-22' })).toBe('2026-12-22');
  });
  it('une seule fois : due à sa date', () => {
    expect(prochaine({ nom: 'Ampoule', freq: { n: 0, u: 'une' }, debut: '2026-12-21' })).toBe('2026-12-21');
  });
  it('remettre à plus tard', () => {
    expect(prochaine({ ...t, reporte: '2026-12-22' })).toBe('2026-12-22');
    expect(prochaine({ ...t, reporte: '2026-12-10' })).toBe('2026-12-19');
  });
  it('tour à tour : au tour de l\'autre', () => {
    expect(aQui(t)).toBe('laura');
    expect(aQui({ ...t, dernierPar: 'laura' })).toBe('flo');
    expect(aQui({ qui: 'laura' })).toBe('laura');
    expect(aQui({ qui: '' })).toBe('');
  });
  it('tri : retard puis aujourd\'hui puis plus tard, pauses écartées', () => {
    const l = tachesTriees({
      a: { nom: 'A', freq: { n: 1, u: 'semaine' }, derniere: '2026-12-19' },
      b: { nom: 'B', freq: { n: 1, u: 'jour' }, derniere: '2026-12-18' },
      c: { nom: 'C', freq: { n: 1, u: 'jour' }, derniere: '2026-12-19' },
      d: { nom: 'D', freq: { n: 1, u: 'jour' }, derniere: '2026-12-01', pause: true },
    }, '2026-12-20');
    expect(l.map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });
  it('six derniers mois', () => {
    const r = parMois({ x: { par: 'flo', le: '2026-12-02' }, y: { par: 'laura', le: '2026-08-03' } }, '2026-12-20');
    expect(r.map((m) => m.mois)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(r[1]).toEqual({ mois: '2026-08', flo: 0, laura: 1 });
  });
  it('compteurs du mois', () => {
    expect(compteurs({ x: { par: 'flo', le: '2026-12-02' }, y: { par: 'laura', le: '2026-12-03' }, z: { par: 'flo', le: '2026-11-30' } }, '2026-12')).toEqual({ flo: 1, laura: 1 });
  });
});

describe('animaux', () => {
  it('propose la date du prochain soin', () => {
    expect(prochainPropose('vermifuge', '2026-12-20')).toBe('2027-03-20');
    expect(prochainPropose('veto', '2026-12-20')).toBe('');
  });
  it('ne garde que le dernier soin de chaque type', () => {
    const r = rappelsSoins({
      a: { animal: 'w', type: 'vermifuge', le: '2026-06-01', prochain: '2026-09-01' },
      b: { animal: 'w', type: 'vermifuge', le: '2026-10-01', prochain: '2027-01-01' },
      c: { animal: 'a', type: 'vermifuge', le: '2026-10-01', prochain: '2026-12-22' },
      d: { animal: 'a', type: 'vaccin', nom: 'Typhus', le: '2026-01-10', prochain: '2027-01-10' },
      e: { animal: 'a', type: 'vaccin', nom: 'Leucose', le: '2025-01-10', prochain: '2026-01-10' },
    }, '2026-12-20');
    expect(r.map((x) => x.id)).toEqual(['e', 'c', 'b', 'd']);
    expect(r[1].jours).toBe(2);
  });
  it('stock : jours restants et durée qui s\'ajuste', () => {
    const s = { nom: 'Croquettes', achatLe: '2026-12-01', duree: 30, alerte: 7 };
    expect(etatStock(s, '2026-12-20')).toMatchObject({ fin: '2026-12-31', jours: 11, etat: 'ok' });
    expect(etatStock(s, '2026-12-26').etat).toBe('bas');
    expect(etatStock(s, '2027-01-02').etat).toBe('vide');
    const r = racheter(s, '2026-12-27');
    expect(r).toMatchObject({ achatLe: '2026-12-27', duree: 26, durees: [26] });
    expect(racheter(r, '2026-12-28').duree).toBe(26);
  });
});

describe('agenda', () => {
  it('anniversaire : prochaine occurrence et âge', () => {
    const e = { titre: 'Laura', type: 'anniv', date: '1995-03-14', annuel: true, anneeConnue: true };
    expect(occurrence(e, '2026-12-20')).toBe('2027-03-14');
    expect(occurrence(e, '2027-03-14')).toBe('2027-03-14');
    expect(ageFete(e, '2026-12-20')).toBe(32);
    expect(occurrence({ date: '2000-02-29', annuel: true }, '2026-12-20')).toBe('2027-02-28');
  });
  it('à venir, en cours et passés', () => {
    const evts = {
      v: { titre: 'Ski', type: 'vacances', date: '2026-12-18', fin: '2026-12-24' },
      r: { titre: 'Dentiste', type: 'rdv', date: '2026-12-22' },
      p: { titre: 'Vieux', type: 'rdv', date: '2026-11-01' },
    };
    expect(aVenir(evts, '2026-12-20').map((x) => [x.id, x.jours])).toEqual([['v', 0], ['r', 2]]);
    expect(passes(evts, '2026-12-20').map((x) => x.id)).toEqual(['p']);
  });
});

describe('accueil', () => {
  it('rassemble ce qui est à faire', () => {
    const d = {
      taches: { a: { nom: 'Litière', freq: { n: 1, u: 'jour' }, derniere: '2026-12-19' }, b: { nom: 'Draps', freq: { n: 2, u: 'semaine' }, derniere: '2026-12-19' } },
      animaux: { w: { nom: 'Willow' } },
      soins: { s: { animal: 'w', type: 'antipuce', le: '2026-11-25', prochain: '2026-12-25' } },
      stocks: { c: { nom: 'Croquettes', achatLe: '2026-11-25', duree: 30 } },
      evenements: {
        cni: { titre: 'Carte d\'identité Flo', type: 'papier', date: '2027-01-10', rappel: 30 },
        loin: { titre: 'Passeport', type: 'papier', date: '2027-06-10', rappel: 30 },
      },
    };
    const r = aFaire(d, '2026-12-20');
    expect(r.taches.map((t) => t.id)).toEqual(['a']);
    expect(r.soins[0]).toMatchObject({ nomAnimal: 'Willow', jours: 5 });
    expect(r.stocks[0]).toMatchObject({ etat: 'bas', jours: 5 });
    expect(r.rappels.map((e) => e.id)).toEqual(['cni']);
  });
});

describe('notification du matin', async () => {
  const { recapitulatif } = await import('../../scripts/notifications.mjs');
  const d = {
    taches: {
      a: { nom: 'Litière', freq: { n: 1, u: 'jour' }, qui: 'tour', derniere: '2026-12-19', dernierPar: 'laura' },
      b: { nom: 'Draps', freq: { n: 1, u: 'jour' }, qui: 'laura', derniere: '2026-12-19' },
      c: { nom: 'Vaisselle', freq: { n: 1, u: 'jour' }, qui: '', derniere: '2026-12-19' },
    },
    animaux: { w: { nom: 'Willow' } },
    soins: { s: { animal: 'w', type: 'vermifuge', le: '2026-09-21', prochain: '2026-12-21' } },
    stocks: {},
    evenements: { l: { titre: 'Laura', type: 'anniv', date: '1995-12-27', annuel: true, anneeConnue: true, rappel: 7 } },
  };
  it('ne garde que les tâches de la personne et les rappels du bon jour', () => {
    const n = recapitulatif(d, 'flo', '2026-12-20');
    expect(n.title).toBe("2 tâches aujourd'hui pour Flo");
    expect(n.body).toContain('🧽 Litière, Vaisselle');
    expect(n.body).toContain('Willow : vermifuge demain');
    expect(n.body).toContain('Laura (31 ans) dans 7 j');
    expect(recapitulatif(d, 'flo', '2026-12-22').body).not.toContain('Laura');
  });
  it('rien à dire : pas de notification', () => {
    expect(recapitulatif({ taches: {} }, 'flo', '2026-12-20')).toBeNull();
  });
});

describe('calendrier et .ics', async () => {
  const { joursDuMois } = await import('./home.js');
  const { texteIcs } = await import('./ics.js');
  it('place les événements sur les jours du mois', () => {
    const j = joursDuMois({
      a: { titre: 'Laura', type: 'anniv', date: '1995-03-14', annuel: true },
      v: { titre: 'Ski', type: 'vacances', date: '2027-02-27', fin: '2027-03-02' },
    }, '2027-03');
    expect(Object.keys(j).sort()).toEqual(['2027-03-01', '2027-03-02', '2027-03-14']);
  });
  it('fichier .ics', () => {
    const t = texteIcs({ titre: 'Laura', type: 'anniv', date: '1995-03-14', annuel: true, rappel: 7 }, new Date('2026-12-20T10:00:00Z'));
    expect(t).toContain('DTSTART;VALUE=DATE:19950314');
    expect(t).toContain('RRULE:FREQ=YEARLY');
    expect(t).toContain('SUMMARY:Anniversaire de Laura');
    expect(t).toContain('TRIGGER:-P7D');
    expect(texteIcs({ titre: 'Dentiste', date: '2026-12-24', heure: '17:30' })).toContain('DTSTART;TZID=Europe/Paris:20261224T173000');
  });
});

describe('véto', async () => {
  const { telVeto } = await import('./home.js');
  it('trouve le numéro', () => {
    expect(telVeto('Clinique du Parc, 04 76 12.34.56')).toBe('0476123456');
    expect(telVeto('Dr Martin')).toBe('');
  });
});
