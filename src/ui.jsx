import { useEffect, useRef, useState } from 'react';

// Icônes au trait (24 × 24).
export const IC = {
  agenda: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 13h3M8 16h6',
  taches: 'M4 6.5l1.8 1.8L9 5M4 12.5l1.8 1.8L9 11M4 18.5l1.8 1.8L9 17M12 7h8M12 13h8M12 19h8',
  maison: 'M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5',
  chat: 'M5 4l3 4h8l3-4v9a7 7 0 0 1-14 0V4zM9.5 12.5v.5M14.5 12.5v.5M11 16h2',
  balance: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 10a4.5 4.5 0 0 1 7 0M12 10l1.5-2',
  cloche: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2zM10 20a2 2 0 0 0 4 0',
  menu: 'M4 7h16M4 12h16M4 17h16',
  plus: 'M12 5v14M5 12h14',
  gauche: 'M15 5l-7 7 7 7',
  droite: 'M9 5l7 7-7 7',
  fermer: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  chercher: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  horloge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  parts: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2 .7 3 2.8 3 6',
  poubelle: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  crayon: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  copier: 'M8 8h11v12H8zM5 16V4h11',
  placard: 'M5 3h14v18H5zM12 3v18M9.5 11v2M14.5 11v2',
  etoile: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
};

export function Icone({ d, taille = 22, className }) {
  return (
    <svg className={className} width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Petite vibration au toucher (Android seulement : iPhone ne le permet pas aux applis web). */
export const vibrer = () => { try { navigator.vibrate?.(8); } catch { /* rien */ } };

/** Feuille qui monte du bas sur téléphone, fenêtre centrée sur ordinateur. Échap ou clic dehors pour fermer. */
export function Feuille({ titre, onFermer, children, pied, large }) {
  const ref = useRef(null);
  // Tirer la feuille vers le bas par son en-tête pour la fermer (comme sur iPhone).
  const [dy, setDy] = useState(0);
  const y0 = useRef(null);
  const tirer = {
    onTouchStart: (e) => { y0.current = e.touches[0].clientY; },
    onTouchMove: (e) => { if (y0.current != null) setDy(Math.max(0, e.touches[0].clientY - y0.current)); },
    onTouchEnd: () => { y0.current = null; if (dy > 90) onFermer(); else setDy(0); },
  };
  useEffect(() => {
    const t = (e) => e.key === 'Escape' && onFermer();
    document.addEventListener('keydown', t);
    document.body.classList.add('fige');
    ref.current?.querySelector('[data-focus]')?.focus();
    return () => { document.removeEventListener('keydown', t); document.body.classList.remove('fige'); };
  }, []); // eslint-disable-line
  return (
    <div className="voile" onClick={onFermer}>
      <div ref={ref} style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined} className={'feuille-bas' + (large ? ' large' : '')} role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()}>
        <div className="feuille-tete" {...tirer}>
          <span className="poignee" aria-hidden="true" />
          <h2>{titre}</h2>
          <button className="rond" aria-label="Fermer" onClick={onFermer}><Icone d={IC.fermer} taille={20} /></button>
        </div>
        <div className="feuille-corps">{children}</div>
        {pied && <div className="feuille-pied">{pied}</div>}
      </div>
    </div>
  );
}

export function Compteur({ valeur, min = 1, max = 20, onChange, label }) {
  return (
    <div className="compteur" role="group" aria-label={label}>
      <button aria-label="Moins" disabled={valeur <= min} onClick={() => onChange(valeur - 1)}>−</button>
      <span aria-live="polite">{valeur}</span>
      <button aria-label="Plus" disabled={valeur >= max} onClick={() => onChange(valeur + 1)}>+</button>
    </div>
  );
}

/** Petite pluie de confettis quand `n` (le nombre de choses à faire) tombe à zéro. */
export function useFete(n) {
  const avant = useRef(n);
  const [fete, setFete] = useState(false);
  useEffect(() => {
    if (avant.current > 0 && n === 0) {
      setFete(true);
      const t = setTimeout(() => setFete(false), 1800);
      avant.current = n;
      return () => clearTimeout(t);
    }
    avant.current = n;
  }, [n]);
  return fete;
}

const COULEURS_FETE = ['#2F5FE0', '#F7A24B', '#0F7A55', '#E84E8A', '#8E5CF0', '#12A5C9'];
export function Confettis() {
  const morceaux = Array.from({ length: 36 }, (_, i) => ({
    x: Math.random() * 100, d: Math.random() * 0.4, r: Math.random() * 360, c: COULEURS_FETE[i % COULEURS_FETE.length], s: 6 + Math.random() * 6,
  }));
  return (
    <div className="confettis" aria-hidden="true">
      {morceaux.map((m, i) => <i key={i} style={{ left: `${m.x}%`, animationDelay: `${m.d}s`, background: m.c, width: m.s, height: m.s * 0.5, transform: `rotate(${m.r}deg)` }} />)}
    </div>
  );
}
