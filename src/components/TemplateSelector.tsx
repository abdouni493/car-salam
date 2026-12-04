/**
 * ══════════════════════════════════════════════════════════════════════════
 * CHOIX D'UN MODÈLE DE DOCUMENT
 * ──────────────────────────────────────────────────────────────────────────
 * Le composant portait sa propre feuille de style dans un <style> en ligne,
 * avec ses propres bleus (#3b82f6), ses propres boutons et ses propres
 * pastilles : un îlot qui ne ressemblait à rien d'autre et restait clair en
 * thème carbone. Tout cela est remplacé par les briques du système.
 *
 * La règle de fond ne bouge pas : AUCUNE sélection automatique. L'utilisateur
 * choisit explicitement son modèle — imprimer un contrat avec le mauvais
 * gabarit est une erreur coûteuse, donc le défaut est « rien ».
 * ══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, FileStack, AlertTriangle, Star, ListChecks } from 'lucide-react';
import { TemplateService, DocumentTemplateRow } from '../services/TemplateService_v2';
import { DocumentType } from '../types';
import {
  Button,
  Badge,
  EmptyState,
  LoadingState,
  Notice,
  staggerContainer,
  staggerItem,
  springSnappy,
} from './ui';

interface TemplateSelectorProps {
  documentType: DocumentType;
  agencyId: string;
  onSelectTemplate: (template: DocumentTemplateRow) => void;
  onCancel?: () => void;
  initialTemplateId?: string;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  documentType,
  agencyId,
  onSelectTemplate,
  onCancel,
  initialTemplateId,
}) => {
  const [templates, setTemplates] = useState<DocumentTemplateRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialTemplateId || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await TemplateService.getTemplatesByType(documentType, agencyId);
        setTemplates(result);
        if (result.length === 0) {
          setError(
            `Aucun modèle trouvé pour « ${documentType} ». Créez-en un dans les modèles de documents.`
          );
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : `Échec du chargement des modèles « ${documentType} »`
        );
      } finally {
        setLoading(false);
      }
    };
    loadTemplates();
  }, [documentType, agencyId]);

  const handleSelect = () => {
    if (!selectedId) {
      setError('Veuillez sélectionner un modèle.');
      return;
    }
    const selected = templates.find((t) => t.id === selectedId);
    if (selected) onSelectTemplate(selected);
  };

  if (loading) {
    return <LoadingState message="Chargement des modèles…" />;
  }

  if (templates.length === 0) {
    return (
      <EmptyState
        icon={FileStack}
        title="Aucun modèle disponible"
        message={error || `Aucun modèle n'existe pour « ${documentType} ».`}
        action={
          onCancel ? (
            <Button variant="outline" onClick={onCancel}>
              Annuler
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* L'erreur de validation (« rien de sélectionné ») n'efface pas la
          liste : on la montre au-dessus, le choix reste à portée de clic. */}
      {error && (
        <Notice tone="error" icon={AlertTriangle}>
          {error}
        </Notice>
      )}

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="space-y-2 max-h-[22rem] overflow-y-auto custom-scrollbar pe-1"
      >
        {templates.map((template) => {
          const active = selectedId === template.id;
          return (
            <motion.button
              key={template.id}
              type="button"
              variants={staggerItem}
              whileHover={{ x: 3 }}
              whileTap={{ scale: 0.99 }}
              transition={springSnappy}
              onClick={() => {
                setSelectedId(template.id);
                setError(null);
              }}
              aria-pressed={active}
              className={`ds-check-card w-full text-start ${
                active ? 'ds-check-card-on ds-check-primary' : ''
              }`}
            >
              {/* Pastille de choix : un rond, pas un bouton radio natif —
                  le natif ignore la couleur du thème. */}
              <span
                className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${
                  active
                    ? 'bg-saas-primary-via border-saas-primary-via text-white'
                    : 'border-saas-text-muted/40'
                }`}
              >
                {active && <Check size={12} strokeWidth={3.5} />}
              </span>

              <span className="flex-1 min-w-0">
                <span className="ds-check-label truncate">{template.name}</span>
              </span>

              <span className="flex items-center gap-1.5 shrink-0">
                {template.is_default && (
                  <Badge tone="primary" icon={Star}>
                    Défaut
                  </Badge>
                )}
                {/* `has_conditions` est sur la LIGNE, pas dans son champ
                    `template` (qui ne porte que le HTML et les styles) :
                    l'ancien `template.template.has_conditions` était donc
                    toujours `undefined` et la pastille ne s'affichait jamais. */}
                {template.has_conditions && (
                  <Badge tone="info" icon={ListChecks}>
                    Conditions
                  </Badge>
                )}
              </span>
            </motion.button>
          );
        })}
      </motion.div>

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-saas-border">
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <Button variant="primary" icon={Check} disabled={!selectedId} onClick={handleSelect}>
          Utiliser ce modèle
        </Button>
      </div>
    </div>
  );
};
