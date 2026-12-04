/**
 * ══════════════════════════════════════════════════════════════════════════
 * MOUVEMENT PARTAGÉ — un seul langage d'animation pour tout le back-office
 * ──────────────────────────────────────────────────────────────────────────
 * Toutes les interfaces (pages, modales, cartes, listes) puisent leurs
 * variantes ici. Conséquence : une modale de Dépenses s'ouvre exactement
 * comme une modale de Contrats, et le réglage se fait en un seul endroit.
 *
 * Règles (cf. design-system/car_salam/MASTER.md §5) :
 *  - on n'animera que `transform` et `opacity` (le compositeur GPU suffit) ;
 *  - l'entrée est un ressort (cause → effet), la sortie est brève et sèche ;
 *  - toute animation décorative reste sous 400 ms.
 * ══════════════════════════════════════════════════════════════════════════
 */
import type { Transition, Variants } from 'motion/react';

/* ── Ressorts ─────────────────────────────────────────────────────────────── */

/** Ressort standard : apparition de surface (modale, panneau, carte). */
export const springSoft: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
  mass: 0.8,
};

/** Ressort vif : micro-interaction (bouton, pastille, bascule). */
export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 32,
  mass: 0.5,
};

/** Ressort ample : tiroir latéral, grande surface qui glisse. */
export const springDrawer: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

/** Courbes CSS jumelles de --ease-enter / --ease-exit (index.css). */
export const easeEnter = [0.22, 1, 0.36, 1] as const;
export const easeExit = [0.4, 0, 1, 1] as const;

/** Sortie : toujours plus courte que l'entrée — on ne fait pas attendre. */
export const exitFast: Transition = { duration: 0.16, ease: easeExit };

/* ── Modales ──────────────────────────────────────────────────────────────── */

/** Voile : un simple fondu, le flou est porté par la classe CSS. */
export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: easeEnter } },
  exit: { opacity: 0, transition: exitFast },
};

/**
 * Panneau de modale : monte de 24 px en se dépliant légèrement.
 * Le `filter: blur` de départ donne l'impression que la surface « se fixe ».
 */
export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 24, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { ...springSoft, filter: { duration: 0.22 } },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 12,
    filter: 'blur(4px)',
    transition: exitFast,
  },
};

/** Variante « feuille » : glisse du bas, pour les modales plein écran mobile. */
export const sheetVariants: Variants = {
  hidden: { opacity: 0, y: '6%', scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: springSoft },
  exit: { opacity: 0, y: '4%', scale: 0.99, transition: exitFast },
};

/* ── Listes et grilles ────────────────────────────────────────────────────── */

/**
 * Conteneur d'une grille de cartes : les enfants entrent en cascade.
 * `delayChildren` laisse la surface se poser avant que le contenu arrive.
 */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.045, delayChildren: 0.04 },
  },
};

/** Carte ou ligne dans une liste animée en cascade. */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.985 },
  visible: { opacity: 1, y: 0, scale: 1, transition: springSoft },
  exit: { opacity: 0, y: -8, scale: 0.98, transition: exitFast },
};

/** Cascade plus serrée, pour les lignes de tableau (plus nombreuses). */
export const rowItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.24, ease: easeEnter } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

/* ── Transitions de page ──────────────────────────────────────────────────── */

/** Changement d'onglet dans la sidebar : glissement vertical très court. */
export const pageVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: easeEnter },
  },
  exit: { opacity: 0, y: -8, transition: { duration: 0.16, ease: easeExit } },
};

/* ── Dépliage (accordéons, filtres, champs conditionnels) ─────────────────── */

/** Hauteur animée : `height: auto` est géré nativement par Motion. */
export const collapseVariants: Variants = {
  hidden: { height: 0, opacity: 0 },
  visible: {
    height: 'auto',
    opacity: 1,
    transition: { height: { ...springSoft }, opacity: { duration: 0.2, delay: 0.05 } },
  },
  exit: {
    height: 0,
    opacity: 0,
    transition: { height: { duration: 0.2, ease: easeExit }, opacity: { duration: 0.1 } },
  },
};

/** Volet horizontal (recherche qui s'ouvre, dates personnalisées). */
export const expandVariants: Variants = {
  hidden: { opacity: 0, width: 0, scale: 0.96 },
  visible: { opacity: 1, width: 'auto', scale: 1, transition: springSoft },
  exit: { opacity: 0, width: 0, scale: 0.96, transition: exitFast },
};

/* ── Micro-interactions ───────────────────────────────────────────────────── */

/** Survol/pression d'un bouton plein. */
export const pressable = {
  whileHover: { y: -1.5, scale: 1.015 },
  whileTap: { scale: 0.97, y: 0 },
  transition: springSnappy,
} as const;

/** Survol/pression d'un bouton-icône (pas de translation, juste l'échelle). */
export const pressableIcon = {
  whileHover: { scale: 1.1 },
  whileTap: { scale: 0.92 },
  transition: springSnappy,
} as const;

/** Survol d'une carte cliquable : elle se soulève. */
export const liftable = {
  whileHover: { y: -4 },
  whileTap: { scale: 0.995 },
  transition: springSoft,
} as const;

/** Infobulle / menu contextuel : s'ouvre depuis son point d'ancrage. */
export const popoverVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: -6 },
  visible: { opacity: 1, scale: 1, y: 0, transition: springSnappy },
  exit: { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12 } },
};

/** Bandeau de notification (succès, erreur) qui tombe du haut. */
export const toastVariants: Variants = {
  hidden: { opacity: 0, y: -14, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: springSoft },
  exit: { opacity: 0, y: -10, scale: 0.98, transition: exitFast },
};

/* ── Accessibilité ───────────────────────────────────────────────────────── */

/**
 * `true` si l'utilisateur a demandé moins d'animations. Les composants
 * s'en servent pour couper les effets décoratifs (l'avion de l'envoi
 * d'email, les pastilles qui pulsent) ; le CSS gère déjà les transitions.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
