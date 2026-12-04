/**
 * ══════════════════════════════════════════════════════════════════════════
 * CONDITIONS DE LOCATION — aperçu avant impression
 * ──────────────────────────────────────────────────────────────────────────
 * DEUX ZONES, DEUX RÈGLES. C'est tout le principe de cet écran :
 *
 *  · L'HABILLAGE (en-tête, pied, boutons, sélecteur de langue) appartient à
 *    l'application : il suit le thème, donc les jetons `saas-*` et les
 *    composants du système. Auparavant il était peint en #003399 écrit en
 *    dur dans des `style={{}}`, un bleu qui ne ressemblait à rien d'autre
 *    dans le produit et restait bleu même en thème carbone.
 *
 *  · LA FEUILLE A4 appartient au DOCUMENT : elle doit rester noir sur blanc,
 *    identique à ce qui sortira de l'imprimante. Ses styles restent donc en
 *    ligne et en dur — c'est voulu, et c'est la raison pour laquelle on ne
 *    les a pas convertis en classes de thème : une feuille qui deviendrait
 *    sombre en mode carbone serait un aperçu mensonger.
 *
 * La couleur d'encre du document est centralisée dans `INK` ci-dessous.
 * ══════════════════════════════════════════════════════════════════════════
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Printer, FileText, Info } from 'lucide-react';
import {
  generateConditionsPrintHTML,
  getConditionsTemplate,
} from '../constants/ConditionsTemplates';
import { Modal, Button, SegmentedTabs, Badge, easeEnter } from './ui';

interface ConditionsPersonalizerProps {
  lang: 'fr' | 'ar';
  reservationId?: string;
  onClose: () => void;
  onSave?: (conditions: string) => void;
  agencyId?: string;
}

/** Encre du document imprimé. Ne suit PAS le thème : c'est du papier. */
const INK = '#1e3a8a';
const INK_SOFT = '#eef2ff';

export const ConditionsPersonalizer: React.FC<ConditionsPersonalizerProps> = ({
  lang,
  onClose,
}) => {
  const [conditionsLanguage, setConditionsLanguage] = useState<'ar' | 'fr'>('ar');
  const [isPrinting, setIsPrinting] = useState(false);

  const template = getConditionsTemplate(conditionsLanguage);
  const isArabic = conditionsLanguage === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const textAlign = (isArabic ? 'right' : 'left') as 'left' | 'right';

  const handlePrint = () => {
    setIsPrinting(true);
    const content = generateConditionsPrintHTML(conditionsLanguage);
    // Le court délai laisse le bouton afficher son état avant que la fenêtre
    // d'impression du navigateur ne gèle le rendu.
    setTimeout(() => {
      const printWindow = window.open('', '', 'height=900,width=800');
      if (printWindow) {
        printWindow.document.write(content);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
      }
      setTimeout(() => setIsPrinting(false), 100);
    }, 300);
  };

  const languageTabs = (size: 'sm' | 'md' = 'sm') => (
    <SegmentedTabs
      size={size}
      value={conditionsLanguage}
      onChange={setConditionsLanguage}
      options={[
        { value: 'fr', label: 'Français' },
        { value: 'ar', label: 'العربية' },
      ]}
    />
  );

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!isPrinting}
      tone="print"
      size="2xl"
      icon={FileText}
      title={lang === 'fr' ? 'Conditions de location' : 'شروط التأجير'}
      subtitle={
        lang === 'fr'
          ? 'Aperçu avant impression · A4, une seule page'
          : 'معاينة قبل الطباعة · A4، صفحة واحدة'
      }
      headerExtra={<div className="hidden sm:block">{languageTabs()}</div>}
      bodyClassName="!p-0"
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <span className="hidden md:flex items-center gap-2 text-xs text-saas-text-muted">
            <Info size={14} className="shrink-0" />
            {lang === 'fr'
              ? 'Modèle standard optimisé pour une page A4'
              : 'نموذج قياسي محسّن لصفحة A4 واحدة'}
          </span>
          <div className="flex items-center gap-2.5 ms-auto">
            <div className="sm:hidden">{languageTabs()}</div>
            <Button variant="outline" onClick={onClose} disabled={isPrinting}>
              {lang === 'fr' ? 'Fermer' : 'إغلاق'}
            </Button>
            <Button variant="print" icon={Printer} loading={isPrinting} onClick={handlePrint}>
              {isPrinting
                ? lang === 'fr' ? 'Impression…' : 'جاري الطباعة…'
                : lang === 'fr' ? 'Imprimer' : 'طباعة'}
            </Button>
          </div>
        </div>
      }
    >
      {/* ══ LE PLATEAU ══ — surface de l'application, elle suit le thème */}
      <div className="bg-saas-bg p-4 sm:p-7">
        <div className="flex items-center justify-center mb-4">
          <Badge tone="neutral">
            {isArabic ? 'العربية' : 'Français'} · A4
          </Badge>
        </div>

        {/* ══ LA FEUILLE ══ — document, volontairement hors du thème */}
        <motion.div
          // Changer de langue retourne la feuille : le mouvement dit que
          // c'est le MÊME document vu dans l'autre langue, pas un autre écran.
          key={conditionsLanguage}
          initial={{ opacity: 0, y: 12, rotateX: 4 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.34, ease: easeEnter }}
          dir={dir}
          className="mx-auto max-w-[210mm] rounded-lg"
          style={{
            background: '#fff',
            color: '#111',
            padding: '44px 48px',
            border: `2px solid ${INK}`,
            boxShadow: '0 24px 64px -20px rgba(0, 0, 0, 0.45)',
            fontFamily: "'Arial', 'Helvetica Neue', sans-serif",
          }}
        >
          {/* Titre du document */}
          <div
            style={{
              textAlign: 'center',
              borderBottom: `3px solid ${INK}`,
              paddingBottom: '14px',
              marginBottom: '22px',
            }}
          >
            <h1
              style={{
                color: INK,
                fontSize: '24px',
                fontWeight: 800,
                margin: '0 0 8px',
                letterSpacing: '0.3px',
              }}
            >
              {template.title}
            </h1>
            <p style={{ color: '#555', fontSize: '14px', margin: 0, fontStyle: 'italic' }}>
              {template.subtitle}
            </p>
          </div>

          {/* Les conditions, sur deux colonnes comme à l'impression */}
          <div style={{ columnCount: 2, columnGap: '30px' }}>
            {template.conditions.map((condition, index) => (
              <section key={index} style={{ breakInside: 'avoid', marginBottom: '14px' }}>
                <h3
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    margin: '0 0 5px',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    color: INK,
                    textAlign,
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0,
                      width: '19px',
                      height: '19px',
                      borderRadius: '5px',
                      background: INK,
                      color: '#fff',
                      fontSize: '11px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {index + 1}
                  </span>
                  {condition.title}
                </h3>
                <ul style={{ listStyle: 'none', margin: 0, paddingInlineStart: '26px' }}>
                  {condition.bullets.map((bullet, bulletIndex) => (
                    <li
                      key={bulletIndex}
                      style={{
                        position: 'relative',
                        paddingInlineStart: '12px',
                        marginBottom: '3px',
                        fontSize: '12.5px',
                        color: '#111',
                        fontWeight: 600,
                        lineHeight: '1.55',
                        textAlign,
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          insetInlineStart: 0,
                          top: '7px',
                          width: '5px',
                          height: '5px',
                          borderRadius: '50%',
                          background: INK,
                        }}
                      />
                      {bullet}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Mention d'acceptation */}
          <div
            style={{
              marginTop: '8px',
              padding: '10px 14px',
              background: INK_SOFT,
              borderRadius: '6px',
              border: '1px solid #c7d2fe',
              color: INK,
              textAlign,
            }}
          >
            <p style={{ fontSize: '13.5px', fontWeight: 700, margin: 0 }}>
              <span style={{ fontWeight: 800, marginInlineEnd: '6px' }}>✓</span>
              {template.acceptance}
            </p>
            <p
              style={{
                fontSize: '12.5px',
                fontWeight: 600,
                fontStyle: 'italic',
                margin: '5px 0 0',
                opacity: 0.85,
              }}
            >
              {template.thanks}
            </p>
          </div>

          {/* Cadres de signature */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '32px',
              marginTop: '28px',
            }}
          >
            {[template.agencySignatureLabel, template.clientSignatureLabel].map((label, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <div
                  style={{
                    border: `2px solid ${INK}`,
                    height: '64px',
                    marginBottom: '10px',
                    background: '#fff',
                    borderRadius: '4px',
                  }}
                />
                <p
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: INK,
                    margin: 0,
                    letterSpacing: '0.2px',
                  }}
                >
                  {label}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </Modal>
  );
};
