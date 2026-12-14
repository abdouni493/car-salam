/**
 * Règle des frais de livraison / restitution — CAR SALAM.
 *
 * QUI PAIE — selon le LIEU de livraison :
 *
 *  1. Aéroport d'ALGER :
 *       - location de MOINS de 10 jours  → frais à la charge du CLIENT ;
 *       - location de 10 jours ou PLUS   → frais à la charge du PROPRIÉTAIRE.
 *  2. TOUS LES AUTRES AÉROPORTS :
 *       - frais SYSTÉMATIQUEMENT à la charge du PROPRIÉTAIRE, quelle que soit
 *         la durée de la location.
 *  3. Livraison d'agence (aller / retour, inter-wilayas) : même règle de durée
 *     que l'aéroport d'Alger.
 *
 * QUI ENCAISSE — toujours CAR SALAM : quel que soit le lieu de livraison ou la
 * durée, les frais de livraison ET de restitution lui sont conservés
 * INTÉGRALEMENT. Ils n'entrent donc jamais dans la base de commission d'un
 * véhicule en conciergerie (cf. `utils/consignmentMath`).
 *
 * « À la charge du propriétaire » signifie : non facturés au client, déduits du
 * reversement au propriétaire.
 */
export const DELIVERY_OWNER_THRESHOLD_DAYS = 10;

/** Montant par défaut des frais de livraison automatiques (DA). */
export const DELIVERY_DEFAULT_FEE_DZD = 300;

/**
 * Montant par défaut de l'option « Livraison à l'aéroport » (DA), ajustable sur
 * chaque réservation.
 *
 * Aéroport d'ALGER : facturée au client en dessous de 10 jours, à la charge du
 * propriétaire à partir de 10 jours. TOUT AUTRE AÉROPORT : toujours à la charge
 * du propriétaire. Dans tous les cas, le montant reste acquis à CAR SALAM.
 */
export const AIRPORT_DELIVERY_FEE_DZD = 3000;

export type DeliveryFeePayer = 'client' | 'owner';

// ─── Aéroports de livraison ─────────────────────────────────────────────────
// Le lieu choisi décide du payeur : seul l'aéroport d'Alger suit la règle des
// 10 jours ; partout ailleurs, c'est le propriétaire du véhicule qui paie.

/** Identifiant de l'aéroport d'Alger — le seul à suivre la règle de durée. */
export const ALGER_AIRPORT_ID = 'alger';

export interface AirportOption {
  id: string;
  fr: string;
  ar: string;
}

/** Aéroports proposés à la livraison (Alger en premier). */
export const DELIVERY_AIRPORTS: AirportOption[] = [
  { id: ALGER_AIRPORT_ID, fr: "Alger — Houari Boumediene", ar: 'الجزائر — هواري بومدين' },
  { id: 'oran',           fr: 'Oran — Ahmed Ben Bella',    ar: 'وهران — أحمد بن بلة' },
  { id: 'constantine',    fr: 'Constantine — Mohamed Boudiaf', ar: 'قسنطينة — محمد بوضياف' },
  { id: 'annaba',         fr: 'Annaba — Rabah Bitat',      ar: 'عنابة — رابح بيطاط' },
  { id: 'setif',          fr: 'Sétif — 8 Mai 1945',        ar: 'سطيف — 8 ماي 1945' },
  { id: 'bejaia',         fr: 'Béjaïa — Abane Ramdane',    ar: 'بجاية — عبان رمضان' },
  { id: 'tlemcen',        fr: 'Tlemcen — Messali El Hadj', ar: 'تلمسان — مصالي الحاج' },
  { id: 'batna',          fr: 'Batna — Mostefa Ben Boulaïd', ar: 'باتنة — مصطفى بن بولعيد' },
  { id: 'biskra',         fr: 'Biskra — Mohamed Khider',   ar: 'بسكرة — محمد خيضر' },
  { id: 'ouargla',        fr: 'Ouargla — Aïn Beïda',       ar: 'ورقلة — عين البيضاء' },
  { id: 'hassi_messaoud', fr: 'Hassi Messaoud — Krim Belkacem', ar: 'حاسي مسعود — كريم بلقاسم' },
  { id: 'ghardaia',       fr: 'Ghardaïa — Noumérat',       ar: 'غرداية — نوميرات' },
  { id: 'tamanrasset',    fr: 'Tamanrasset — Aguenar',     ar: 'تمنراست — أڨنار' },
  { id: 'other',          fr: 'Autre aéroport',            ar: 'مطار آخر' },
];

/** Libellé d'un aéroport dans la langue de l'interface. */
export const airportLabel = (airportId: string | null | undefined, lang: string = 'fr'): string => {
  const found = DELIVERY_AIRPORTS.find(a => a.id === airportId);
  if (!found) return lang === 'ar' ? 'مطار' : 'Aéroport';
  return lang === 'ar' ? found.ar : found.fr;
};

/** L'aéroport d'Alger est le seul où la durée décide du payeur. */
export const isAlgerAirport = (airportId: string | null | undefined): boolean =>
  (airportId || ALGER_AIRPORT_ID) === ALGER_AIRPORT_ID;

/**
 * Lieu de livraison, du point de vue de la règle de facturation.
 *  - `alger_airport` : aéroport d'Alger → règle des 10 jours ;
 *  - `other_airport` : tout autre aéroport → propriétaire, toujours ;
 *  - `agency`        : livraison d'agence (aller / retour) → règle des 10 jours.
 */
export type DeliveryDestination = 'alger_airport' | 'other_airport' | 'agency';

/** Lieu correspondant à un aéroport choisi (aucun ⇒ Alger, l'option historique). */
export const airportDestination = (airportId: string | null | undefined): DeliveryDestination =>
  isAlgerAirport(airportId) ? 'alger_airport' : 'other_airport';

/**
 * Payeur des frais pour un lieu de livraison donné.
 *
 * Hors aéroport d'Alger, les frais d'aéroport sont TOUJOURS à la charge du
 * propriétaire ; ailleurs, la durée décide.
 */
export const getDestinationFeePayer = (
  destination: DeliveryDestination,
  totalDays: number,
  thresholdDays: number = DELIVERY_OWNER_THRESHOLD_DAYS,
): DeliveryFeePayer =>
  destination === 'other_airport' ? 'owner' : getDeliveryFeePayer(totalDays, thresholdDays);

/** Normalise un seuil de jours (valeur positive), en retombant sur le défaut. */
export const resolveDeliveryThreshold = (thresholdDays?: number): number => {
  const n = Number(thresholdDays);
  return Number.isFinite(n) && n > 0 ? n : DELIVERY_OWNER_THRESHOLD_DAYS;
};

export const getDeliveryFeePayer = (
  totalDays: number,
  thresholdDays: number = DELIVERY_OWNER_THRESHOLD_DAYS,
): DeliveryFeePayer =>
  totalDays >= resolveDeliveryThreshold(thresholdDays) ? 'owner' : 'client';

/**
 * Les frais de livraison ne sont ajoutés au total facturé au client que
 * lorsqu'ils sont à sa charge (durée < seuil). Au-delà, ils sont déduits du
 * reversement au propriétaire et n'apparaissent pas sur sa facture.
 */
export const getClientDeliveryFee = (
  deliveryFee: number,
  totalDays: number,
  thresholdDays: number = DELIVERY_OWNER_THRESHOLD_DAYS,
): number =>
  deliveryFee > 0 && getDeliveryFeePayer(totalDays, thresholdDays) === 'client' ? deliveryFee : 0;

/** Frais à la charge du propriétaire (durée >= seuil) — déduits de son reversement. */
export const getOwnerDeliveryFee = (
  deliveryFee: number,
  totalDays: number,
  thresholdDays: number = DELIVERY_OWNER_THRESHOLD_DAYS,
): number =>
  deliveryFee > 0 && getDeliveryFeePayer(totalDays, thresholdDays) === 'owner' ? deliveryFee : 0;

/** Décomposition des frais de livraison / restitution d'une location. */
export interface DeliveryFeeSplit {
  /** Option « livraison aéroport » portée par `reservations.delivery_fee`. */
  vehicleFee: number;
  /** Aéroport de livraison retenu (défaut : Alger, l'option historique). */
  airportId: string;
  /** Lieu de livraison des frais `vehicleFee`. */
  destination: DeliveryDestination;
  /** Payeur des frais d'aéroport. */
  vehicleFeePayer: DeliveryFeePayer;
  /** Frais d'agence aller + retour (lignes de services, catégorie `livraison`). */
  agencyFees: number;
  /** Payeur des frais d'agence — règle des 10 jours. */
  agencyFeesPayer: DeliveryFeePayer;
  /** Total des frais de livraison + restitution — 100 % acquis à CAR SALAM. */
  total: number;
  /**
   * Payeur de l'ensemble : `client`, `owner`, ou `mixed` quand les frais
   * d'aéroport et d'agence ne sont pas à la charge de la même partie (par
   * exemple une livraison à Oran, toujours au propriétaire, avec des frais
   * d'agence facturés au client sur une location de moins de 10 jours).
   */
  payer: DeliveryFeePayer | 'mixed';
  /** Part facturée au client (ajoutée à son total). */
  clientPaid: number;
  /** Part prise en charge par le propriétaire (déduite de son reversement). */
  ownerPaid: number;
}

/**
 * Décompose les frais (aéroport + agence) d'une location : montant, lieu et
 * payeur de chaque source.
 */
export const splitDeliveryFees = (
  vehicleFee: number,
  agencyFees: number,
  totalDays: number,
  thresholdDays: number = DELIVERY_OWNER_THRESHOLD_DAYS,
  airportId: string | null | undefined = ALGER_AIRPORT_ID,
): DeliveryFeeSplit => {
  const v = Math.max(0, Number(vehicleFee) || 0);
  const a = Math.max(0, Number(agencyFees) || 0);
  const resolvedAirport = airportId || ALGER_AIRPORT_ID;
  const destination = airportDestination(resolvedAirport);
  const vehicleFeePayer = getDestinationFeePayer(destination, totalDays, thresholdDays);
  const agencyFeesPayer = getDeliveryFeePayer(totalDays, thresholdDays);

  const clientPaid = (vehicleFeePayer === 'client' ? v : 0) + (agencyFeesPayer === 'client' ? a : 0);
  const ownerPaid = (vehicleFeePayer === 'owner' ? v : 0) + (agencyFeesPayer === 'owner' ? a : 0);

  // Payeur d'ensemble : seules les sources réellement facturées comptent, pour
  // qu'une location sans frais d'agence ne soit pas étiquetée « mixte ».
  const payers = new Set<DeliveryFeePayer>();
  if (v > 0) payers.add(vehicleFeePayer);
  if (a > 0) payers.add(agencyFeesPayer);
  const payer: DeliveryFeePayer | 'mixed' =
    payers.size > 1 ? 'mixed' : (payers.values().next().value ?? agencyFeesPayer);

  return {
    vehicleFee: v,
    airportId: resolvedAirport,
    destination,
    vehicleFeePayer,
    agencyFees: a,
    agencyFeesPayer,
    total: v + a,
    payer,
    clientPaid,
    ownerPaid,
  };
};
