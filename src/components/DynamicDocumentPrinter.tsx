import React, { useState, useEffect } from 'react';
import { DocumentType } from '../types';
import { TemplateService, DocumentTemplateRow } from '../services/TemplateService';
import { RenderService } from '../services/RenderService';
import { PrintService } from '../services/PrintService';
import { TemplateSelector } from './TemplateSelector';
import { TemplateSaveModal } from './TemplateSaveModal';
import {
  Printer, Plus, AlertCircle, CheckCircle, Download, FileStack, Eye,
} from 'lucide-react';
import {
  Button, Notice, Section, Badge, LoadingState, Modal,
} from './ui';

interface DynamicDocumentPrinterProps {
  documentType: DocumentType;
  agencyId: string;
  documentData: {
    client?: any;
    reservation?: any;
    car?: any;
    payments?: any[];
    agencySettings?: any;
  };
  onPrint?: () => void;
  customTitle?: string;
}

export const DynamicDocumentPrinter: React.FC<DynamicDocumentPrinterProps> = ({
  documentType,
  agencyId,
  documentData,
  onPrint,
  customTitle,
}) => {
  const [template, setTemplate] = useState<DocumentTemplateRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSelector, setShowSelector] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    loadDefaultTemplate();
  }, [documentType, agencyId]);

  const loadDefaultTemplate = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get default template from database (STRICT: throws if not found)
      const defaultTemplate = await TemplateService.getDefaultTemplate(
        documentType,
        agencyId
      );

      setTemplate(defaultTemplate);
    } catch (err) {
      console.error('Error loading template:', err);
      const msg = err instanceof Error ? err.message : 'Erreur lors du chargement du modèle';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const buildDocumentTitle = (): string => {
    if (customTitle) return customTitle;

    const titles: Record<DocumentType, string> = {
      contrat: 'Contrat de Location',
      devis: 'Devis',
      facture: 'Facture',
      engagement: 'Engagement de Location',
      recu: 'Reçu de Versement',
    };

    return titles[documentType] || 'Document';
  };

  const handlePrint = async () => {
    if (!template) {
      setError('Aucun modèle sélectionné');
      return;
    }

    try {
      setPrinting(true);
      setError(null);

      // STRICT: Use unified PrintService.printDocument pipeline
      // This is the ONLY print method - all documents use identical path
      await PrintService.printDocument({
        type: documentType,
        reservation: documentData.reservation,
        templateId: template.id,
        agencyId: agencyId,
        lang: 'fr',
      });

      if (onPrint) {
        onPrint();
      }
    } catch (err) {
      console.error('Error printing:', err);
      const msg = err instanceof Error ? err.message : 'Erreur lors de l\'impression';
      setError(msg);
    } finally {
      setPrinting(false);
    }
  };

  const buildCustomStyles = (styles?: any): string => {
    if (!styles) return '';

    let css = '';

    if (styles.font) {
      css += `body { font-family: ${styles.font}, Arial, sans-serif; }`;
    }

    if (styles.fontSize) {
      css += `body { font-size: ${styles.fontSize}; }`;
    }

    return css;
  };

  const handlePreview = async () => {
    if (!template) {
      setError('Aucun modèle sélectionné');
      return;
    }

    try {
      setError(null);
      
      // For preview, just open template HTML in new window
      const previewWindow = window.open('', '', 'width=900,height=700');
      if (!previewWindow) {
        setError('Impossible d\'ouvrir l\'aperçu - vérifier les popups bloqués');
        return;
      }

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <title>${buildDocumentTitle()}</title>
            <style>
              * { margin: 0; padding: 0; box-sizing: border-box; }
              body { font-family: Arial, sans-serif; padding: 20px; }
              ${template.template.styles || ''}
            </style>
          </head>
          <body>
            ${template.template.html}
            <div style="margin-top: 40px; text-align: center; border-top: 1px solid #ddd; padding-top: 20px;">
              <button onclick="window.print()" style="padding: 10px 20px; font-size: 14px; cursor: pointer; background: #0066cc; color: white; border: none; border-radius: 4px;">
                🖨️ Imprimer
              </button>
              <button onclick="window.close()" style="padding: 10px 20px; font-size: 14px; cursor: pointer; background: #666; color: white; border: none; border-radius: 4px; margin-left: 10px;">
                ✕ Fermer
              </button>
            </div>
          </body>
        </html>
      `;
      previewWindow.document.write(html);
      previewWindow.document.close();
    } catch (err) {
      console.error('Error previewing:', err);
      const msg = err instanceof Error ? err.message : 'Erreur lors de l\'aperçu';
      setError(msg);
    }
  };

  return (
    <div className="space-y-4">
      {/* Error Message */}
      {error && (
        <Notice tone="error" icon={AlertCircle}>
          {error}
        </Notice>
      )}

      {/* Modèle chargé — le nom en évidence : c'est LUI qui déterminera la
          mise en page du document imprimé, il ne doit pas se lire en petit. */}
      {!loading && template && (
        <Notice tone="success" icon={CheckCircle}>
          <span className="block font-bold">Modèle chargé : {template.name}</span>
          <span className="block font-normal opacity-80 mt-0.5">
            Prêt à imprimer, ou choisissez un autre modèle.
          </span>
        </Notice>
      )}

      {loading && <LoadingState message="Chargement du modèle…" />}

      {/* ══ ACTIONS ══
          Teintées par intention : bleu/indigo pour imprimer, vert pour
          enregistrer, neutre pour changer de modèle. */}
      {!loading && (
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="print"
            icon={Printer}
            loading={printing}
            disabled={!template}
            onClick={handlePrint}
          >
            {printing ? 'Impression…' : 'Imprimer'}
          </Button>

          <Button
            variant="outline"
            icon={FileStack}
            disabled={!template}
            onClick={() => setShowSelector(true)}
          >
            Autre modèle
          </Button>

          <Button variant="success" icon={Plus} onClick={() => setShowSaveModal(true)}>
            Enregistrer le modèle
          </Button>

          <Button variant="ghost" icon={Eye} disabled={!template} onClick={handlePreview}>
            Aperçu
          </Button>
        </div>
      )}

      {/* Choix du modèle — présenté dans la coquille de modale commune, avec
          la même animation d'ouverture que le reste du produit. */}
      <Modal
        open={showSelector}
        onClose={() => setShowSelector(false)}
        tone="print"
        size="lg"
        icon={FileStack}
        title="Choisir un modèle"
        subtitle={`Document : ${documentType}`}
      >
        <TemplateSelector
          documentType={documentType}
          agencyId={agencyId}
          onSelectTemplate={(selectedTemplate) => {
            setTemplate(selectedTemplate);
            setShowSelector(false);
          }}
          onCancel={() => setShowSelector(false)}
        />
      </Modal>

      {/* Template Save Modal */}
      {showSaveModal && template && (
        <TemplateSaveModal
          documentType={documentType}
          agencyId={agencyId}
          templateHtml={template.template.html}
          templateStyles={template.template.styles}
          onSave={() => {
            loadDefaultTemplate(); // Reload to show saved template
          }}
          onClose={() => setShowSaveModal(false)}
        />
      )}

      {/* Récapitulatif du modèle en vigueur */}
      {!loading && template && (
        <Section title="Modèle actuel" icon={FileStack}>
          <dl className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { k: 'Nom', v: template.name },
              { k: 'Type', v: template.template_type },
            ].map(({ k, v }) => (
              <div key={k}>
                <dt className="ds-label">{k}</dt>
                <dd className="text-sm font-semibold text-saas-text-main mt-1 truncate">{v}</dd>
              </div>
            ))}
            <div>
              <dt className="ds-label">Par défaut</dt>
              <dd className="mt-1.5">
                <Badge tone={template.is_default ? 'success' : 'neutral'}>
                  {template.is_default ? 'Oui' : 'Non'}
                </Badge>
              </dd>
            </div>
          </dl>
        </Section>
      )}
    </div>
  );
};
