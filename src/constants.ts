import {
  LayoutDashboard,
  CalendarRange,
  FileSignature,
  Car as CarIcon,
  Wrench,
  Users,
  Building2,
  UserCog,
  TrendingDown,
  Globe,
  ShoppingCart,
  PiggyBank,
  FileBarChart,
  Settings,
} from 'lucide-react';
import { SidebarItem, SidebarGroupId, Agency, Car, Language } from './types';

/**
 * Scène Spline 3D du hero de la page d'accueil publique.
 * TODO : coller ici l'URL .splinecode d'une scène de VOITURE dont vous avez
 * les droits (export "Code" → "React" dans votre compte Spline, ex :
 * "https://prod.spline.design/xxxxxxxx/scene.splinecode").
 * Tant que cette constante est vide, le hero affiche le visuel statique
 * (anneaux animés + logo) — rien ne casse.
 */
export const HERO_SPLINE_SCENE_URL = '';

/**
 * Intitulés des sections de la barre latérale. Quatorze entrées à la file
 * forment un mur illisible ; regroupées par métier, on retrouve un écran
 * d'un coup d'œil.
 */
export const SIDEBAR_GROUPS: { id: SidebarGroupId; label: Record<Language, string> }[] = [
  { id: 'pilotage',     label: { fr: 'Pilotage',      ar: 'القيادة' } },
  { id: 'exploitation', label: { fr: 'Exploitation',  ar: 'التشغيل' } },
  { id: 'repertoire',   label: { fr: 'Répertoire',    ar: 'الدليل' } },
  { id: 'finance',      label: { fr: 'Finance',       ar: 'المالية' } },
  { id: 'web',          label: { fr: 'Site web',      ar: 'الموقع' } },
  { id: 'systeme',      label: { fr: 'Système',       ar: 'النظام' } },
];

/**
 * Les écrans du back-office. `icon` est un composant lucide : il se teinte
 * avec le thème et reste net à toute taille, ce qu'un émoji ne sait pas faire.
 */
export const SIDEBAR_ITEMS: SidebarItem[] = [
  // ── Pilotage : ce qu'on regarde en arrivant le matin
  { id: 'dashboard',    group: 'pilotage',     icon: LayoutDashboard, label: { fr: 'Tableau de bord', ar: 'لوحة القيادة' } },
  { id: 'planner',      group: 'pilotage',     icon: CalendarRange,   label: { fr: 'Planificateur',   ar: 'المخطط' } },

  // ── Exploitation : la flotte et les contrats
  { id: 'reservations', group: 'exploitation', icon: FileSignature,   label: { fr: 'Contrats',        ar: 'العقود' } },
  { id: 'vehicles',     group: 'exploitation', icon: CarIcon,         label: { fr: 'Véhicules',       ar: 'المركبات' } },
  { id: 'maintenance',  group: 'exploitation', icon: Wrench,          label: { fr: 'Maintenance',     ar: 'الصيانة' } },

  // ── Répertoire : les personnes et les lieux
  { id: 'clients',      group: 'repertoire',   icon: Users,           label: { fr: 'Clients',         ar: 'العملاء' } },
  { id: 'agencies',     group: 'repertoire',   icon: Building2,       label: { fr: 'Agences',         ar: 'الوكالات' } },
  { id: 'team',         group: 'repertoire',   icon: UserCog,         label: { fr: 'Équipe',          ar: 'الفريق' } },

  // ── Finance : ce qui entre et ce qui sort
  { id: 'expenses',     group: 'finance',      icon: TrendingDown,    label: { fr: 'Dépenses',        ar: 'المصاريف' } },
  { id: 'car-gains',    group: 'finance',      icon: PiggyBank,       label: { fr: 'Bénéfices par véhicule', ar: 'أرباح المركبات' } },
  { id: 'reports',      group: 'finance',      icon: FileBarChart,    label: { fr: 'Rapports',        ar: 'التقارير' } },

  // ── Site web : la vitrine publique et ses commandes
  { id: 'web-mgmt',     group: 'web',          icon: Globe,           label: { fr: 'Gestion du site', ar: 'إدارة الموقع' } },
  { id: 'web-orders',   group: 'web',          icon: ShoppingCart,    label: { fr: 'Commandes site',  ar: 'طلبات الموقع' } },

  // ── Système
  { id: 'config',       group: 'systeme',      icon: Settings,        label: { fr: 'Settings',        ar: 'الإعدادات' } },
];

// Agencies data
export const AGENCIES: Agency[] = [
  {
    id: '1',
    name: 'Agence Centre Ville',
    address: '123 Rue Principal, Alger Centre',
    city: 'Alger'
  },
  {
    id: '2',
    name: 'Agence Aéroport',
    address: 'Aéroport Houari Boumediene, Alger',
    city: 'Alger'
  },
  {
    id: '3',
    name: 'Agence Oran',
    address: '456 Boulevard de la République, Oran',
    city: 'Oran'
  },
  {
    id: '4',
    name: 'Agence Constantine',
    address: '789 Rue de France, Constantine',
    city: 'Constantine'
  }
];

// Car images data
export const CAR_IMAGES = {
  toyota: [
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=500&h=400&fit=crop'
  ],
  renault: [
    'https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop'
  ],
  peugeot: [
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop'
  ],
  citroen: [
    'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=500&h=400&fit=crop'
  ],
  bmw: [
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop'
  ],
  mercedes: [
    'https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=400&fit=crop'
  ],
  audi: [
    'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop'
  ],
  default: [
    'https://images.unsplash.com/photo-1560958089-b8a63dd8aa8b?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=500&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=400&fit=crop'
  ]
};

export const TRANSLATIONS = {
  fr: {
    login: 'Connexion',
    email: 'Email',
    password: 'Mot de passe',
    username: 'Nom d\'utilisateur',
    signup: 'Créer un compte',
    admin: 'Administrateur',
    worker: 'Employé',
    driver: 'Chauffeur',
    logout: 'Déconnexion',
    welcome: 'Bienvenue',
    changeLang: 'العربية',
  },
  ar: {
    login: 'تسجيل الدخول',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    username: 'اسم المستخدم',
    signup: 'إنشاء حساب',
    admin: 'مدير',
    worker: 'موظف',
    driver: 'سائق',
    logout: 'تسجيل الخروج',
    welcome: 'مرحباً',
    changeLang: 'Français',
  }
};
