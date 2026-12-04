/**
 * ══════════════════════════════════════════════════════════════════════════
 * ENVOI D'UN DOCUMENT PAR EMAIL
 * ──────────────────────────────────────────────────────────────────────────
 * L'écran est une SÉQUENCE, pas un formulaire figé. Trois états se
 * succèdent dans la même fenêtre (`phase`) :
 *
 *   form    → on choisit le destinataire, la langue, le document ;
 *   sending → le formulaire s'efface, une enveloppe s'envole ;
 *   sent    → l'enveloppe devient une coche, la fenêtre se referme seule.
 *
 * POURQUOI UNE ANIMATION ET PAS UN SABLIER. Générer le PDF puis appeler
 * Brevo prend deux à quatre secondes. Un bouton « Envoi… » laisse croire
 * que rien ne se passe ; une enveloppe qui traverse l'écran raconte le
 * trajet du document et rend l'attente lisible. L'animation n'est pas un
 * décor : elle dit ce que la machine est en train de faire.
 *
 * L'ensemble du mouvement se coupe si l'utilisateur a demandé moins
 * d'animations (`prefersReducedMotion`) — on retombe alors sur un simple
 * indicateur de progression.
 * ══════════════════════════════════════════════════════════════════════════
 */
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Mail,
  MailCheck,
  Check,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  Receipt,
  Handshake,
  ScrollText,
  SearchCheck,
  CalendarCheck,
  UserRound,
  AtSign,
  Languages,
  Save,
} from 'lucide-react';
import { Language, ReservationDetails } from '../types';
import { EmailService } from '../services/emailService';
import { DatabaseService } from '../services/DatabaseService';
import {
  Modal,
  Button,
  Field,
  Input,
  Checkbox,
  Notice,
  Badge,
  SegmentedTabs,
  springSoft,
  springSnappy,
  easeEnter,
  prefersReducedMotion,
} from './ui';

interface SendContractModalProps {
  lang: Language;
  reservation: ReservationDetails;
  onClose: () => void;
}

type DocumentKind =
  | 'contract'
  | 'devis'
  | 'recu'
  | 'engagement'
  | 'facture'
  | 'inspection'
  | 'reservation';

type Phase = 'form' | 'sending' | 'sent';

/** Les documents envoyables, chacun avec son icône et sa teinte. */
const DOCUMENTS: {
  id: DocumentKind;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  fr: string;
  ar: string;
}[] = [
  { id: 'contract',    icon: FileText,             fr: 'Contrat',     ar: 'عقد' },
  { id: 'devis',       icon: FileSpreadsheet,      fr: 'Devis',       ar: 'عرض أسعار' },
  { id: 'recu',        icon: Receipt,              fr: 'Reçu',        ar: 'إيصال' },
  { id: 'engagement',  icon: Handshake,            fr: 'Engagement',  ar: 'التزام' },
  { id: 'facture',     icon: ScrollText,           fr: 'Facture',     ar: 'الفاتورة' },
  { id: 'inspection',  icon: SearchCheck,          fr: 'Inspection',  ar: 'فحص' },
  { id: 'reservation', icon: CalendarCheck,        fr: 'Réservation', ar: 'الحجز' },
];

export const SendContractModal: React.FC<SendContractModalProps> = ({
  lang,
  reservation,
  onClose,
}) => {
  const T = (fr: string, ar: string) => (lang === 'fr' ? fr : ar);

  const [clientEmail, setClientEmail] = useState(reservation.client.email || '');
  const [senderEmail, setSenderEmail] = useState('');
  const [templateLang, setTemplateLang] = useState<'fr' | 'ar'>('ar');
  const [documentType, setDocumentType] = useState<DocumentKind>('contract');
  const [phase, setPhase] = useState<Phase>('form');
  const [loadingSender, setLoadingSender] = useState(true);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [saveEmailToClient, setSaveEmailToClient] = useState(false);

  const reduced = useMemo(prefersReducedMotion, []);
  const loading = phase === 'sending';

  // Adresse d'expédition : celle des contacts du site. Sans elle, Brevo
  // refuserait l'envoi, donc on prévient tout de suite plutôt qu'à l'échec.
  useEffect(() => {
    const loadSenderEmail = async () => {
      try {
        setLoadingSender(true);
        const contacts = await DatabaseService.getWebsiteContacts();
        if (contacts.email) {
          setSenderEmail(contacts.email);
        } else {
          setNotification({
            type: 'error',
            message: T(
              'Email de contact non configuré. Renseignez-le dans Settings.',
              'لم يتم تكوين بريد الاتصال. يرجى تكوينه في الإعدادات.'
            ),
          });
        }
      } catch (error) {
        console.error('Error loading sender email:', error);
        setNotification({
          type: 'error',
          message: T(
            "Erreur lors du chargement de l'email de contact",
            'خطأ في تحميل بريد الاتصال'
          ),
        });
      } finally {
        setLoadingSender(false);
      }
    };
    loadSenderEmail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // Les messages d'erreur disparaissent seuls : l'utilisateur corrige et
  // réessaie, il n'a pas à fermer un bandeau.
  useEffect(() => {
    if (!notification || notification.type === 'success') return;
    const timer = setTimeout(() => setNotification(null), 6000);
    return () => clearTimeout(timer);
  }, [notification]);

  const activeDoc = DOCUMENTS.find((d) => d.id === documentType) ?? DOCUMENTS[0];
  const docName = activeDoc[lang];

  const handleSendEmail = async () => {
    const trimmedEmail = clientEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setNotification({
        type: 'error',
        message: T(
          'Veuillez entrer une adresse email valide',
          'يرجى إدخال عنوان بريد إلكتروني صحيح'
        ),
      });
      return;
    }

    if (!senderEmail) {
      setNotification({
        type: 'error',
        message: T('Email de contact non configuré', 'بريد الاتصال غير مكون'),
      });
      return;
    }

    try {
      setPhase('sending');
      setNotification(null);

      const htmlContent = await EmailService.generateDocumentHTML(
        reservation,
        templateLang,
        documentType
      );

      const result = await EmailService.sendContractEmail({
        clientEmail: trimmedEmail,
        clientName: `${reservation.client.firstName} ${reservation.client.lastName}`,
        reservationId: reservation.id,
        senderEmail,
        htmlContent,
        templateLang,
        documentType,
      });

      if (result.success) {
        if (saveEmailToClient && trimmedEmail !== reservation.client.email) {
          try {
            await DatabaseService.updateClient(reservation.client.id, { email: trimmedEmail });
          } catch (updateError) {
            // L'email est parti : échouer ici serait pire que de ne pas
            // mémoriser l'adresse. On trace, et on continue.
            console.error('Error updating client email:', updateError);
          }
        }

        setPhase('sent');
        // La coche reste à l'écran le temps d'être vue, puis la fenêtre part.
        setTimeout(onClose, 1700);
      } else {
        setPhase('form');
        setNotification({
          type: 'error',
          message: result.message || T("Erreur lors de l'envoi", 'خطأ في الإرسال'),
        });
      }
    } catch (error: any) {
      console.error('Error sending email:', error);
      setPhase('form');
      setNotification({
        type: 'error',
        message:
          error.message || T("Erreur lors de l'envoi du document", 'خطأ في إرسال المستند'),
      });
    }
  };

  const emailChanged = Boolean(clientEmail) && clientEmail !== reservation.client.email;

  return (
    <Modal
      open
      onClose={onClose}
      // Pendant l'envoi, un clic sur le voile ne doit pas interrompre la
      // requête : la fenêtre se verrouille jusqu'au résultat.
      dismissable={phase === 'form'}
      tone="mail"
      size="md"
      icon={Mail}
      title={T('Envoyer un document', 'إرسال مستند')}
      subtitle={T('Par email, au format PDF', 'عبر البريد الإلكتروني بصيغة PDF')}
      footer={
        phase === 'form' ? (
          <div className="flex gap-3 w-full">
            <Button variant="outline" block onClick={onClose}>
              {T('Annuler', 'إلغاء')}
            </Button>
            <Button
              variant="mail"
              block
              icon={Send}
              onClick={handleSendEmail}
              disabled={!clientEmail || !senderEmail || loadingSender}
            >
              {T(`Envoyer le ${docName.toLowerCase()}`, `إرسال ${docName}`)}
            </Button>
          </div>
        ) : undefined
      }
    >
      <AnimatePresence mode="wait">
        {/* ══════════ ÉTAT 1 — LE FORMULAIRE ══════════ */}
        {phase === 'form' && (
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.97, filter: 'blur(4px)' }}
            transition={{ duration: 0.22, ease: easeEnter }}
            className="space-y-5"
          >
            {/* Le client concerné */}
            <div className="ds-well p-4 flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-xl bg-saas-surface border border-saas-border flex items-center justify-center shrink-0 text-saas-primary-via">
                <UserRound size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-saas-text-main truncate">
                  {reservation.client.firstName} {reservation.client.lastName}
                </p>
                <p className="text-xs text-saas-text-muted mt-0.5">
                  {T('Réservation', 'الحجز')} #{reservation.id}
                </p>
              </div>
              <Badge tone="info">{activeDoc[lang]}</Badge>
            </div>

            {/* Destinataire */}
            <Field
              label={T('Email du client', 'بريد العميل')}
              required
              hint={
                senderEmail
                  ? `${T('Expéditeur', 'المرسل')} : ${senderEmail}`
                  : loadingSender
                    ? T('Chargement de l\'expéditeur…', 'جاري تحميل المرسل…')
                    : undefined
              }
            >
              <div className="relative">
                <AtSign
                  size={15}
                  className="absolute ltr:left-3 rtl:right-3 top-1/2 -translate-y-1/2 text-saas-text-muted pointer-events-none"
                />
                <Input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client@example.com"
                  dir="ltr"
                  className="ltr:pl-9 rtl:pr-9"
                />
              </div>
            </Field>

            {/* Langue du document */}
            <Field label={T('Langue du document', 'لغة المستند')}>
              <SegmentedTabs
                value={templateLang}
                onChange={setTemplateLang}
                options={[
                  { value: 'fr', label: 'Français', icon: Languages },
                  { value: 'ar', label: 'العربية', icon: Languages },
                ]}
                className="w-full [&>button]:flex-1"
              />
            </Field>

            {/* Type de document — une grille d'icônes plutôt qu'une liste :
                on reconnaît la facture à sa forme, pas à son libellé. */}
            <Field label={T('Type de document', 'نوع المستند')}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DOCUMENTS.map((doc) => {
                  const active = documentType === doc.id;
                  const DocIcon = doc.icon;
                  return (
                    <motion.button
                      key={doc.id}
                      type="button"
                      onClick={() => setDocumentType(doc.id)}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      transition={springSnappy}
                      className={`ds-doc-chip ${active ? 'ds-doc-chip-on' : ''}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="doc-chip-active"
                          transition={springSoft}
                          className="ds-doc-chip-bg"
                        />
                      )}
                      <span className="relative z-10 flex flex-col items-center gap-1.5">
                        <DocIcon size={18} />
                        <span className="text-[11px] font-bold">{doc[lang]}</span>
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </Field>

            {/* Mémoriser l'adresse : proposé seulement si elle a changé. */}
            <AnimatePresence>
              {emailChanged && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={springSoft}
                  className="overflow-hidden"
                >
                  <Checkbox
                    card
                    tone="info"
                    icon={Save}
                    checked={saveEmailToClient}
                    onChange={setSaveEmailToClient}
                    label={T('Enregistrer cet email pour le client', 'احفظ هذا البريد للعميل')}
                    hint={T(
                      'La fiche client sera mise à jour',
                      'سيتم تحديث بطاقة العميل'
                    )}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {notification && (
                <Notice
                  key={notification.message}
                  tone={notification.type === 'info' ? 'info' : notification.type}
                  icon={notification.type === 'error' ? AlertCircle : Check}
                >
                  {notification.message}
                </Notice>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ══════════ ÉTAT 2 — L'ENVOI ══════════
            L'enveloppe traverse la scène en laissant une traînée, puis sort
            par la droite ; les étapes s'inscrivent dessous. */}
        {phase === 'sending' && (
          <motion.div
            key="sending"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="py-10 flex flex-col items-center text-center"
          >
            <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
              {/* Onde émise au départ */}
              {!reduced && (
                <span className="absolute w-20 h-20 rounded-full border-2 border-cyan-400/50 ds-ripple" />
              )}

              {/* Traînée horizontale */}
              {!reduced && (
                <span className="absolute left-[18%] right-[18%] h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent ds-mail-trail" />
              )}

              <motion.span
                // L'enveloppe part de la gauche, traverse, et repart : la
                // boucle dure le temps de la requête, quelle qu'en soit la durée.
                animate={
                  reduced
                    ? { opacity: [0.4, 1, 0.4] }
                    : { x: ['-120%', '0%', '130%'], y: [6, -10, 4], rotate: [-8, 0, 10], opacity: [0, 1, 0] }
                }
                transition={{
                  duration: reduced ? 1.2 : 1.6,
                  repeat: Infinity,
                  ease: reduced ? 'easeInOut' : easeEnter,
                  times: reduced ? undefined : [0, 0.45, 1],
                }}
                className="relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center text-white"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #22d3ee, #0e7490)',
                  boxShadow: '0 12px 32px -8px rgba(34, 211, 238, 0.65)',
                }}
              >
                <Send size={26} />
              </motion.span>
            </div>

            <h3 className="font-display font-black uppercase tracking-tight text-lg text-saas-text-main mt-2">
              {T(`Envoi du ${docName.toLowerCase()}…`, `جاري إرسال ${docName}…`)}
            </h3>
            <p className="text-sm text-saas-text-muted mt-1.5">{clientEmail}</p>

            {/* Les deux étapes réelles du traitement, dans l'ordre. */}
            <div className="flex flex-col gap-2 mt-7 w-full max-w-xs">
              {[
                T('Génération du PDF', 'إنشاء ملف PDF'),
                T('Remise au serveur de messagerie', 'التسليم إلى خادم البريد'),
              ].map((step, i) => (
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.75, ...springSoft }}
                  className="flex items-center gap-2.5 text-xs font-semibold text-saas-text-muted"
                >
                  <motion.span
                    animate={{ scale: [1, 1.35, 1], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}
                    className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0"
                  />
                  {step}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ══════════ ÉTAT 3 — ENVOYÉ ══════════ */}
        {phase === 'sent' && (
          <motion.div
            key="sent"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springSoft}
            className="py-12 flex flex-col items-center text-center"
          >
            <motion.span
              // Le médaillon « rebondit » une fois : c'est le geste qui dit
              // que quelque chose s'est conclu.
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: [0, 1.18, 1], rotate: 0 }}
              transition={{ duration: 0.55, ease: easeEnter, times: [0, 0.65, 1] }}
              className="relative w-20 h-20 rounded-3xl flex items-center justify-center text-white"
              style={{
                backgroundImage: 'linear-gradient(135deg, #34d399, #059669)',
                boxShadow: '0 16px 40px -10px rgba(16, 185, 129, 0.7)',
              }}
            >
              <MailCheck size={34} />
              {/* Halo qui s'écarte une seule fois */}
              <motion.span
                initial={{ scale: 1, opacity: 0.6 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.9, ease: easeEnter }}
                className="absolute inset-0 rounded-3xl border-2 border-emerald-400"
              />
            </motion.span>

            <motion.h3
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, ...springSoft }}
              className="font-display font-black uppercase tracking-tight text-lg text-saas-text-main mt-6"
            >
              {T('Document envoyé', 'تم إرسال المستند')}
            </motion.h3>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.33, ...springSoft }}
              className="text-sm text-saas-text-muted mt-2"
            >
              {docName} · {clientEmail}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
};
