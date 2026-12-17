/**
 * Règle des frais de livraison / restitution — CAR SALAM.
 *
 * QUI PAIE — selon le LIEU de livraison :
 *
 *  1. AÉROPORT D'ALGER (Houari Boumediene) — le SEUL lieu où la durée compte :
 *       - location de MOINS de 10 jours  → frais à la charge du CLIENT : ils
 *         s'AJOUTENT au total de la réservation (facture + contrat) ;
 *       - location de 10 jours ou PLUS   → frais à la charge du PROPRIÉTAIRE du
 *         véhicule : ils ne sont PAS ajoutés au total payé par le client, et
 *         ils sont DÉDUITS de la part du propriétaire dans « Bénéfices par
 *         véhicule ».
 *         Exemple : 11 jours, total 11 000 DA, livraison 3 000 DA, propriétaire
 *         à 50 % → le client paie 11 000 DA ; part propriétaire 5 500 DA −
 *         3 000 DA de livraison = 2 500 DA ; l'agence garde 5 500 + 3 000 DA.
 *  2. TOUTES LES AUTRES AGENCES (y compris les agences d'Alger hors aéroport)
 *     ET TOUS LES AUTRES AÉROPORTS :
 *       - frais TOUJOURS à la charge du CLIENT, ajoutés au total, quelle que
 *         soit la durée de la location.
 *
 * La règle vaut pour TOUS les frais de livraison de la réservation : option
 * « livraison » comme frais d'agence aller / retour.
 *
 * LE LIEU EST DÉDUIT DU LIEU DE DÉPART de la réservation (agence / aéroport de
 * départ choisi à l'étape 1), avec reprise en main possible par l'agent.
 *
 * QUI ENCAISSE — toujours CAR SALAM : les frais ne sont jamais reversés au
 * propriétaire ; ils n'entrent donc jamais dans la base de commission d'un
 * véhicule en conciergerie (cf. `utils/consignmentMath`).
 */
export const DELIVERY_OWNER_THRESHOLD_DAYS = 10;

/** Montant par défaut des frais de livraison automatiques (DA). */
export const DELIVERY_DEFAULT_FEE_DZD = 300;

/**
 * Montant par défaut des frais de livraison (DA), ajustable sur chaque
 * réservation. Aéroport d'Alger : client sous 10 jours, propriétaire à partir
 * de 10 jours. Partout ailleurs : client. Toujours acquis à CAR SALAM.
 */
export const AIRPORT_DELIVERY_FEE_DZD = 3000;

export type DeliveryFeePayer = 'client' | 'owner';

// ─── Lieux de livraison ─────────────────────────────────────────────────────
// Le lieu choisi décide du payeur : seul l'aéroport d'Alger suit la règle des
// 10 jours ; partout ailleurs (autres aéroports, toutes les agences), c'est le
// client qui paie.

/** Identifiant de l'aéroport d'Alger — le seul à suivre la règle de durée. */
export const ALGER_AIRPORT_ID = 'alger';

/** Identifiant générique de tout autre aéroport. */
export const OTHER_AIRPORT_ID = 'other';

/** Identifiant d'une agence (hors aéroport), à Alger comme ailleurs. */
export const AGENCY_PLACE_ID = 'agency';

export interface AirportOption {
  id: string;
  fr: string;
  ar: string;
}

/** Lieux proposés à la livraison (aéroport d'Alger en premier). */
export const DELIVERY_AIRPORTS: AirportOption[] = [
  { id: ALGER_AIRPORT_ID, fr: "Aéroport d'Alger — Houari Boumediene", ar: 'مطار الجزائر — هواري بومدين' },
  { id: AGENCY_PLACE_ID,  fr: 'Agence (hors aéroport)',   ar: 'وكالة (خارج المطار)' },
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
  { id: OTHER_AIRPORT_ID, fr: 'Autre aéroport',            ar: 'مطار آخر' },
];

/** Libellé d'un lieu de livraison dans la langue de l'interface. */
export const airportLabel = (airportId: string | null | undefined, lang: string = 'fr'): string => {
  const found = DELIVERY_AIRPORTS.find(a => a.id === airportId);
  if (!found) return lang === 'ar' ? 'مطار' : 'Aéroport';
  return lang === 'ar' ? found.ar : found.fr;
};

/**
 * Houari Boumediene (Alger) : le seul aéroport où la durée décide du payeur.
 * Aucun lieu mémorisé ⇒ Alger : réservations antérieures, où l'option ne
 * visait que l'aéroport d'Alger.
 */
export const isAlgerAirport = (airportId: string | null | undefined): boolean =>
  (airportId || ALGER_AIRPORT_ID) === ALGER_AIRPORT_ID;

/**
 * Lieu de livraison, du point de vue de la règle de facturation.
 *  - `alger_airport` : aéroport d'Alger → règle des 10 jours ;
 *  - `other_airport` : tout autre aéroport → client, toujours ;
 *  - `agency`        : agence hors aéroport (Alger compris) → client, toujours.
 */
export type DeliveryDestination = 'alger_airport' | 'other_airport' | 'agency';

/** Lieu correspondant à un identifiant mémorisé (aucun ⇒ aéroport d'Alger). */
export const airportDestination = (airportId: string | null | undefined): DeliveryDestination =>
  isAlgerAirport(airportId)
    ? 'alger_airport'
    : airportId === AGENCY_PLACE_ID ? 'agency' : 'other_airport';

/**
 * Texte comparable : sans accents latins ni signes arabes (hamza, voyelles),
 * en minuscules — « Alger », « ALGER » et « الجزائر » doivent se reconnaître.
 */
const normalizePlace = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u0655\u0670]/g, '')
    .toLowerCase();

const ALGER_RE = /alger|algiers|dar el beida|dar-el-beida|الجزاير|الجزائر/;
const AIRPORT_RE = /aeroport|airport|aerogare|terminal|مطار/;
const HOUARI_RE = /houari|boumedien|هواري|بومدين/;

/** Le lieu désigné se trouve-t-il à Alger (aéroport ou ville) ? */
export const isAlgerPlace = (...parts: unknown[]): boolean => {
  const text = parts.map(normalizePlace).join(' ');
  return ALGER_RE.test(text) || HOUARI_RE.test(text);
};

/** Le lieu désigné est-il un aéroport (Alger ou ailleurs) ? */
export const isAirportPlace = (...parts: unknown[]): boolean => {
  const text = parts.map(normalizePlace).join(' ');
  return AIRPORT_RE.test(text) || HOUARI_RE.test(text);
};

/**
 * Le lieu désigné est-il l'AÉROPORT d'Alger (Houari Boumediene) ? Une agence
 * d'Alger hors aéroport (centre-ville…) ne l'est pas : ses frais sont facturés
 * au client comme pour toute autre agence.
 */
export const isAlgerAirportPlace = (...parts: unknown[]): boolean => {
  const text = parts.map(normalizePlace).join(' ');
  return HOUARI_RE.test(text) || (AIRPORT_RE.test(text) && ALGER_RE.test(text));
};

/** Agence / aéroport tel qu'il arrive de la base : seuls ces champs comptent. */
export interface DeliveryPlace {
  name?: string | null;
  city?: string | null;
  address?: string | null;
}

/**
 * Lieu de livraison DÉDUIT du lieu de départ de la réservation :
 *  - aéroport d'Alger            → `alger` (règle des 10 jours) ;
 *  - autre aéroport              → `other` (client) ;
 *  - toute agence hors aéroport  → `agency` (client).
 * Sans agence identifiable, on retombe sur l'aéroport d'Alger — le
 * comportement historique de l'option.
 */
export const airportIdForPlace = (place: DeliveryPlace | null | undefined): string => {
  if (!place) return ALGER_AIRPORT_ID;
  if (isAlgerAirportPlace(place.name, place.city, place.address)) return ALGER_AIRPORT_ID;
  if (isAirportPlace(place.name, place.city, place.address)) return OTHER_AIRPORT_ID;
  return AGENCY_PLACE_ID;
};

/** Lieu de livraison déduit d'une agence de départ. */
export const destinationForPlace = (place: DeliveryPlace | null | undefined): DeliveryDestination =>
  airportDestination(airportIdForPlace(place));

/**
 * Payeur des frais pour un lieu de livraison donné.
 *
 * Seul l'aéroport d'Alger dépend de la durée (< 10 jours : client ; au-delà :
 * propriétaire du véhicule). Partout ailleurs, les frais sont TOUJOURS
 * facturés au client.
 */
export const getDestinationFeePayer = (
  destination: DeliveryDestination,
  totalDays: number,
  thresholdDays: number = DELIVERY_OWNER_THRESHOLD_DAYS,
): DeliveryFeePayer =>
  destination === 'alger_airport' ? getDeliveryFeePayer(totalDays, thresholdDays) : 'client';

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
  /** Payeur des frais d'agence — même lieu de livraison, donc même règle. */
  agencyFeesPayer: DeliveryFeePayer;
  /** Total des frais de livraison + restitution — 100 % acquis à CAR SALAM. */
  total: number;
  /**
   * Payeur de l'ensemble : `client` ou `owner`. `mixed` reste possible dans le
   * type pour les données historiques, mais les deux sources suivent désormais
   * le même lieu de livraison.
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
  // Les frais d'agence (aller / retour) suivent le MÊME lieu de livraison : hors
  // aéroport d'Alger, ils sont facturés au client quelle que soit la durée.
  const agencyFeesPayer = getDestinationFeePayer(destination, totalDays, thresholdDays);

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
