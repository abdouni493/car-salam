/**
 * Frais de livraison par AGENCE (aller / retour).
 *
 * Chaque agence porte deux montants :
 *   - « aller »  : facturé quand elle est l'agence de DÉPART de la location ;
 *   - « retour » : facturé quand elle est l'agence de RETOUR.
 * Même agence au départ et au retour → les deux montants de cette agence.
 *
 * Aucune colonne n'a été ajoutée en base :
 *   - les montants de l'agence vivent dans `services` (cf. DatabaseService
 *     .getAgencyDeliveryPrices) ;
 *   - les frais retenus pour une réservation sont deux lignes de
 *     `reservation_services` (catégorie `livraison`), écrites aussi bien par le
 *     planificateur que par la RPC `create_website_reservation` du site public.
 *   Le total de la réservation (`total_price`) les inclut déjà.
 */
import type { Agency } from '../types';

/** Catégorie des lignes `services` qui stockent les tarifs d'une agence. */
export const AGENCY_DELIVERY_CATEGORY = 'agency_delivery';
/** Catégorie des lignes `reservation_services` des frais de livraison. */
export const RESERVATION_DELIVERY_CATEGORY = 'livraison';

/**
 * Préfixe de `description` qui marque l'AÉROPORT de livraison retenu.
 *
 * L'aéroport décide du payeur (Alger : règle des 10 jours ; ailleurs : toujours
 * le propriétaire), il doit donc rester lisible sur la réservation enregistrée.
 * Il est stocké sur une ligne de service dédiée, à 0 DA : le montant lui-même
 * vit dans `reservations.delivery_fee`, et le dupliquer ici le compterait deux
 * fois. Cette ligne n'est donc jamais une ligne de frais — elle est exclue de
 * `getReservationDeliveryLines`.
 */
export const AIRPORT_DESCRIPTION_PREFIX = 'airport:';

export type DeliveryLeg = 'aller' | 'retour';

export interface AgencyDeliverySelection {
  aller: { enabled: boolean; amount: number; agencyName?: string };
  retour: { enabled: boolean; amount: number; agencyName?: string };
}

const num = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));

/** Tarifs proposés pour un couple agence de départ / agence de retour. */
export function defaultDeliveryForAgencies(
  agencies: Agency[],
  departureAgencyId?: string | null,
  returnAgencyId?: string | null,
): AgencyDeliverySelection {
  const dep = agencies.find(a => a.id === departureAgencyId);
  // Pas d'agence de retour distincte : on revient à l'agence de départ.
  const ret = agencies.find(a => a.id === (returnAgencyId || departureAgencyId));
  const aller = num(dep?.deliveryPriceAller);
  const retour = num(ret?.deliveryPriceRetour);
  return {
    aller: { enabled: aller > 0, amount: aller, agencyName: dep?.name },
    retour: { enabled: retour > 0, amount: retour, agencyName: ret?.name },
  };
}

/** Montant effectivement facturé (DA). */
export function deliverySelectionTotal(sel: AgencyDeliverySelection | null | undefined): number {
  if (!sel) return 0;
  return (sel.aller.enabled ? num(sel.aller.amount) : 0) + (sel.retour.enabled ? num(sel.retour.amount) : 0);
}

export const deliveryLegLabel = (leg: DeliveryLeg, lang: 'fr' | 'ar' | string = 'fr') =>
  lang === 'ar'
    ? (leg === 'aller' ? 'رسوم التوصيل (ذهاب)' : 'رسوم التوصيل (إياب)')
    : (leg === 'aller' ? 'Frais de livraison (aller)' : 'Frais de livraison (retour)');

/** Lignes `reservation_services` à enregistrer pour une sélection. */
export function deliverySelectionToServices(sel: AgencyDeliverySelection | null | undefined) {
  if (!sel) return [];
  const out: { category: string; service_name: string; description: string; price: number }[] = [];
  (['aller', 'retour'] as DeliveryLeg[]).forEach(leg => {
    const l = sel[leg];
    if (l.enabled && num(l.amount) > 0) {
      out.push({
        category: RESERVATION_DELIVERY_CATEGORY,
        service_name: deliveryLegLabel(leg) + (l.agencyName ? ` — ${l.agencyName}` : ''),
        description: leg,
        price: num(l.amount),
      });
    }
  });
  return out;
}

/** Une ligne de service porte-t-elle l'aéroport de livraison (et non un montant) ? */
export const isAirportMarkerService = (s: any): boolean =>
  !!s
  && s.category === RESERVATION_DELIVERY_CATEGORY
  && typeof s.description === 'string'
  && s.description.startsWith(AIRPORT_DESCRIPTION_PREFIX);

/** Une ligne de service (snapshot DB ou objet du wizard) est-elle un frais de livraison d'agence ? */
export const isAgencyDeliveryService = (s: any): boolean =>
  !!s && s.category === RESERVATION_DELIVERY_CATEGORY;

/**
 * Ligne `reservation_services` qui mémorise l'aéroport de livraison choisi.
 *
 * `price` vaut 0 depuis le back-office : le montant y vit dans
 * `reservations.delivery_fee`, le dupliquer le compterait deux fois. Le site
 * public, lui, ne peut pas écrire cette colonne (la RPC `create_website_
 * reservation` ne l'insère pas) : il porte donc le montant sur cette ligne, et
 * `getReservationAirportFee` additionne les deux sources.
 */
export const airportMarkerService = (airportId: string, label: string, price = 0) => ({
  category: RESERVATION_DELIVERY_CATEGORY,
  service_name: `Livraison aéroport — ${label}`,
  description: `${AIRPORT_DESCRIPTION_PREFIX}${airportId}`,
  price: Math.max(0, Math.round(Number(price) || 0)),
});

/**
 * Nom du lieu de livraison mémorisé sur la réservation (nom de l'agence ou de
 * l'aéroport de départ), `null` si aucune ligne ne le porte.
 */
export const getReservationPlaceLabel = (services: any[] | null | undefined): string | null => {
  const marker = (services || []).find(isAirportMarkerService);
  const name = String(marker?.service_name || '');
  const label = name.split(' — ')[1];
  return label ? label.trim() : null;
};

/** Montant porté par les lignes « aéroport » d'une réservation (0 si aucune). */
export const getReservationAirportFee = (services: any[] | null | undefined): number =>
  (services || [])
    .filter(isAirportMarkerService)
    .reduce((sum, s) => sum + num(s.price), 0);

/**
 * Aéroport de livraison d'une réservation enregistrée, `null` si aucun n'a été
 * mémorisé (réservations antérieures : l'option ne visait que l'aéroport
 * d'Alger, c'est donc lui qui s'applique par défaut).
 */
export const getReservationAirportId = (services: any[] | null | undefined): string | null => {
  const marker = (services || []).find(isAirportMarkerService);
  if (!marker) return null;
  const id = String(marker.description).slice(AIRPORT_DESCRIPTION_PREFIX.length).trim();
  return id || null;
};

export interface ReservationDeliveryLine {
  leg: DeliveryLeg;
  label: string;
  amount: number;
}

/** Frais de livraison d'une réservation enregistrée, lus depuis ses services. */
export function getReservationDeliveryLines(services: any[] | null | undefined): ReservationDeliveryLine[] {
  return (services || [])
    .filter(s => isAgencyDeliveryService(s) && !isAirportMarkerService(s))
    .map(s => {
      const leg: DeliveryLeg = s.description === 'retour' ? 'retour' : 'aller';
      return {
        leg,
        label: s.service_name || s.name || deliveryLegLabel(leg),
        amount: num(s.price),
      };
    })
    .sort((a, b) => (a.leg === b.leg ? 0 : a.leg === 'aller' ? -1 : 1));
}

export const reservationDeliveryTotal = (services: any[] | null | undefined) =>
  getReservationDeliveryLines(services).reduce((sum, l) => sum + l.amount, 0);

/** Sélection reconstruite depuis les services d'une réservation déjà enregistrée. */
export function selectionFromServices(services: any[] | null | undefined): AgencyDeliverySelection {
  const lines = getReservationDeliveryLines(services);
  const pick = (leg: DeliveryLeg) => {
    const l = lines.find(x => x.leg === leg);
    const agencyName = l?.label.split(' — ')[1];
    return { enabled: !!l, amount: l?.amount ?? 0, agencyName };
  };
  return { aller: pick('aller'), retour: pick('retour') };
}
