/**
 * ══════════════════════════════════════════════════════════════════════════
 * MODALE — la coquille partagée de toutes les fenêtres du back-office
 * ──────────────────────────────────────────────────────────────────────────
 * Elle apporte, une fois pour toutes :
 *  - l'animation d'ouverture / fermeture (cf. ui/motion.ts) ;
 *  - le voile flouté qui ferme au clic ;
 *  - la fermeture à la touche Échap ;
 *  - le verrouillage du défilement de la page derrière ;
 *  - un corps qui défile SEUL, en-tête et pied restant visibles ;
 *  - une hauteur bornée à l'écran visible (100dvh, correct sur iOS).
 *
 * L'appelant ne gère plus que son contenu.
 * ══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { backdropVariants, modalVariants } from './motion';
import { Button, IconButton } from './Button';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

const SIZES: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-6xl',
  full: 'max-w-[96rem]',
};

/** Teinte de l'en-tête : dit de quoi parle la fenêtre d'un seul coup d'œil. */
export type ModalTone =
  | 'primary'
  | 'print'
  | 'mail'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral';

const TONES: Record<ModalTone, string> = {
  primary: 'ds-modal-head-primary',
  print: 'ds-modal-head-print',
  mail: 'ds-modal-head-mail',
  success: 'ds-modal-head-success',
  warning: 'ds-modal-head-warning',
  danger: 'ds-modal-head-danger',
  neutral: 'ds-modal-head-neutral',
};

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Icône du médaillon de l'en-tête. */
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  tone?: ModalTone;
  size?: ModalSize;
  /** Contenu du pied : généralement des <Button>. */
  footer?: React.ReactNode;
  /** Bloc libre entre le titre et le corps (sélecteur de langue, onglets…). */
  headerExtra?: React.ReactNode;
  /** Un clic sur le voile ferme la fenêtre. Couper pendant un envoi. */
  dismissable?: boolean;
  /** Le corps ne défile pas (l'enfant gère son propre défilement). */
  bodyScroll?: boolean;
  /** Classes supplémentaires du corps (padding sur mesure). */
  bodyClassName?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  tone = 'primary',
  size = 'md',
  footer,
  headerExtra,
  dismissable = true,
  bodyScroll = true,
  bodyClassName = '',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  // Échap ferme. Posé sur le document : la fenêtre n'a pas besoin du focus,
  // et l'écouteur disparaît avec elle (pas de fuite entre deux modales).
  useEffect(() => {
    if (!open || !dismissable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, dismissable, onClose]);

  // Gèle le défilement de la page derrière la modale. On restaure la valeur
  // précédente plutôt que d'écrire '' : deux modales empilées ne se marchent
  // donc pas sur les pieds.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            key="backdrop"
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={dismissable ? onClose : undefined}
            className="absolute inset-0 ds-modal-backdrop"
          />

          <motion.div
            key="panel"
            ref={panelRef}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            className={`relative z-10 w-full ${SIZES[size]} max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col ds-modal`}
          >
            {/* ── En-tête ── */}
            <div className={`ds-modal-head ${TONES[tone]}`}>
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                {Icon && (
                  <motion.span
                    // Le médaillon arrive après la surface : l'œil suit la
                    // fenêtre, puis l'icône lui dit de quoi il s'agit.
                    initial={{ scale: 0.4, opacity: 0, rotate: -12 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    transition={{ delay: 0.08, type: 'spring', stiffness: 420, damping: 24 }}
                    className="ds-modal-head-icon"
                  >
                    <Icon size={20} />
                  </motion.span>
                )}
                <div className="min-w-0">
                  <h2 className="ds-modal-title">{title}</h2>
                  {subtitle && <p className="ds-modal-subtitle">{subtitle}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {headerExtra}
                <IconButton
                  icon={X}
                  label="Fermer"
                  size="sm"
                  variant="ghost"
                  onClick={onClose}
                  className="ds-modal-close"
                />
              </div>
            </div>

            {/* ── Corps : la SEULE zone qui défile ── */}
            <div
              className={`flex-1 min-h-0 ${
                bodyScroll ? 'overflow-y-auto custom-scrollbar overscroll-contain' : 'overflow-hidden flex flex-col'
              } ds-modal-body ${bodyClassName}`}
            >
              {children}
            </div>

            {/* ── Pied collé en bas ── */}
            {footer && <div className="ds-modal-foot">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/**
 * Fenêtre de confirmation. Évite de réécrire le même « êtes-vous sûr ? »
 * dans chaque page, et garantit que l'action destructrice est toujours à
 * droite, en rouge, avec le même mouvement.
 */
export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  loading = false,
  icon,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      icon={icon}
      tone={tone}
      size="sm"
      dismissable={!loading}
      footer={
        <div className="flex gap-3 w-full">
          <Button variant="outline" block onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'warning' ? 'warning' : tone === 'primary' ? 'primary' : 'danger'}
            block
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="text-sm text-saas-text-muted leading-relaxed">{message}</div>
    </Modal>
  );
};
