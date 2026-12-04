/**
 * ══════════════════════════════════════════════════════════════════════════
 * BOUTONS — le vocabulaire d'action unique du back-office
 * ──────────────────────────────────────────────────────────────────────────
 * Toutes les couleurs passent par les jetons `saas-*` ou par les familles
 * Tailwind que theme-carbon.css sait retourner. Aucune valeur hexadécimale
 * en dur : un bouton écrit ici est donc juste en clair ET en carbone.
 *
 * Trois composants :
 *  - <Button>      action avec libellé (barre d'outils, pied de modale) ;
 *  - <IconButton>  action carrée sans libellé (fermer, rafraîchir) ;
 *  - <ActionIcon>  pastille d'action d'une carte / d'une ligne de tableau,
 *                  teintée par intention (voir, modifier, imprimer…).
 * ══════════════════════════════════════════════════════════════════════════
 */
import React from 'react';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { springSnappy } from './motion';

/* ── Variantes de remplissage ─────────────────────────────────────────────── */

export type ButtonVariant =
  | 'primary' // action principale (rouge sang en carbone)
  | 'secondary' // action neutre appuyée
  | 'outline' // action secondaire, surface transparente
  | 'ghost' // action tertiaire, aucune bordure
  | 'danger' // suppression, annulation définitive
  | 'success' // validation, encaissement
  | 'warning' // action à vérifier
  | 'print' // impression / export (indigo)
  | 'mail'; // envoi par email (cyan → bleu)

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZES: Record<ButtonSize, string> = {
  xs: 'h-8 px-3 text-[11px] gap-1.5 rounded-lg',
  sm: 'h-9 px-3.5 text-xs gap-2 rounded-xl',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-7 text-sm gap-2.5 rounded-2xl',
};

const ICON_SIZES: Record<ButtonSize, number> = { xs: 13, sm: 15, md: 17, lg: 18 };

/**
 * Chaque variante est une classe `ds-btn-*` définie dans index.css : le dégradé,
 * l'ombre colorée et l'état de survol y vivent, ce qui laisse ce fichier
 * lisible et permet au thème carbone de réagir à une seule règle.
 */
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'ds-btn ds-btn-primary',
  secondary: 'ds-btn ds-btn-secondary',
  outline: 'ds-btn ds-btn-outline',
  ghost: 'ds-btn ds-btn-ghost',
  danger: 'ds-btn ds-btn-danger',
  success: 'ds-btn ds-btn-success',
  warning: 'ds-btn ds-btn-warning',
  print: 'ds-btn ds-btn-print',
  mail: 'ds-btn ds-btn-mail',
};

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icône à gauche du libellé. Passer le composant lucide, pas un élément. */
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  /** Icône à droite (chevron, flèche). */
  iconRight?: React.ComponentType<{ size?: number; className?: string }>;
  /** Remplace l'icône par un spinner et bloque le clic. */
  loading?: boolean;
  /** Occupe toute la largeur disponible. */
  block?: boolean;
  children?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  block = false,
  disabled,
  className = '',
  children,
  ...rest
}) => {
  const isOff = disabled || loading;
  const iconPx = ICON_SIZES[size];

  return (
    <motion.button
      type="button"
      // `whileHover` est posé sur le composant et non en CSS : Motion compose
      // la transformation avec celle de `whileTap`, sans saccade au relâchement.
      whileHover={isOff ? undefined : { y: -1.5, scale: 1.015 }}
      whileTap={isOff ? undefined : { scale: 0.97, y: 0 }}
      transition={springSnappy}
      disabled={isOff}
      className={`${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`}
      {...(rest as any)}
    >
      {loading ? (
        <Loader2 size={iconPx} className="animate-spin shrink-0" />
      ) : (
        Icon && <Icon size={iconPx} className="shrink-0" />
      )}
      {children && <span className="truncate">{children}</span>}
      {IconRight && !loading && <IconRight size={iconPx} className="shrink-0" />}
    </motion.button>
  );
};

/* ── Bouton-icône ─────────────────────────────────────────────────────────── */

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  /** Obligatoire : c'est le `title` et l'`aria-label` du bouton. */
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const ICON_BTN_SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 w-7 rounded-lg',
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-11 w-11 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
};

export const IconButton: React.FC<IconButtonProps> = ({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  ...rest
}) => {
  const isOff = disabled || loading;
  return (
    <motion.button
      type="button"
      title={label}
      aria-label={label}
      whileHover={isOff ? undefined : { scale: 1.1 }}
      whileTap={isOff ? undefined : { scale: 0.92 }}
      transition={springSnappy}
      disabled={isOff}
      className={`${VARIANTS[variant]} ${ICON_BTN_SIZES[size]} !px-0 ${className}`}
      {...(rest as any)}
    >
      {loading ? (
        <Loader2 size={ICON_SIZES[size]} className="animate-spin" />
      ) : (
        <Icon size={ICON_SIZES[size]} />
      )}
    </motion.button>
  );
};

/* ── Pastille d'action (cartes, lignes de tableau) ────────────────────────── */

/**
 * Intentions, pas couleurs : l'appelant dit « imprimer », le système choisit
 * la teinte. Changer la couleur de toutes les impressions du produit se fait
 * donc sur une seule ligne.
 */
export type ActionTone =
  | 'view'
  | 'edit'
  | 'print'
  | 'mail'
  | 'money'
  | 'delete'
  | 'neutral'
  | 'contract'
  | 'invoice';

const TONES: Record<ActionTone, string> = {
  view: 'ds-act-view',
  edit: 'ds-act-edit',
  print: 'ds-act-print',
  mail: 'ds-act-mail',
  money: 'ds-act-money',
  delete: 'ds-act-delete',
  neutral: 'ds-act-neutral',
  contract: 'ds-act-contract',
  invoice: 'ds-act-invoice',
};

export interface ActionIconProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  tone?: ActionTone;
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
  loading?: boolean;
  /** Affiche le libellé à côté de l'icône (barres d'action larges). */
  showLabel?: boolean;
  className?: string;
}

export const ActionIcon: React.FC<ActionIconProps> = ({
  icon: Icon,
  label,
  tone = 'neutral',
  onClick,
  disabled,
  loading,
  showLabel = false,
  className = '',
}) => {
  const isOff = disabled || loading;
  return (
    <motion.button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={isOff}
      whileHover={isOff ? undefined : { scale: 1.08, y: -1 }}
      whileTap={isOff ? undefined : { scale: 0.92 }}
      transition={springSnappy}
      className={`ds-act ${TONES[tone]} ${showLabel ? 'px-3 gap-1.5' : 'w-9'} ${className}`}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : <Icon size={15} />}
      {showLabel && (
        <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
      )}
    </motion.button>
  );
};

/* ── Barre d'actions ──────────────────────────────────────────────────────── */

/**
 * Regroupe des <ActionIcon> dans un rail discret. Sur une carte, cela évite
 * la rangée de pastilles flottantes : les actions forment un objet unique.
 */
export const ActionBar: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`ds-actionbar ${className}`}>{children}</div>
);
