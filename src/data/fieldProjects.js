// "Projets terrain" section: three projects, each with a small interactive demo.
// All names, codes and plates used by the demos are fictional.
export const fieldProjects = [
  {
    id: 'club',
    tab: 'Club',
    name: 'Privilège Luxury Club',
    summary: 'Le club tourne avec un seul système : adhérents, accès aux tourniquets et tâches répétitives automatisées.',
    points: [
      'Gestion des adhérents, abonnements et paiements',
      'Contrôle d’accès par badge et QR aux tourniquets',
      'Rapports, rappels et identifiants automatisés',
      'Application mobile iOS et Android',
    ],
    stack: ['Flutter', 'PHP', 'MySQL', 'ZKTeco'],
  },
  {
    id: 'inventory',
    tab: 'Inventaire',
    name: 'Inventaire des immobilisations',
    client: 'SOMAGEC',
    summary: 'L’agent scanne le code-barres de chaque bien, l’application compare avec le registre et sort les écarts.',
    points: [
      'Campagnes d’inventaire par site',
      'Lecture des codes-barres au lecteur intégré',
      'Doublons, transferts et demandes de réforme',
      'Validation de la campagne et rapports',
    ],
    stack: ['Flutter', 'Kotlin', 'PHP', 'SQL Server'],
  },
  {
    id: 'trucks',
    tab: 'Camions',
    name: 'File d’attente des camions',
    summary: 'La caméra lit la plaque, la barrière s’ouvre et chaque camion reçoit son quai dans l’ordre d’arrivée.',
    points: [
      'Lecture automatique des plaques (LAPI)',
      'Pilotage des barrières',
      'File d’attente et affectation en temps réel',
      'Rôle : chef de projet et développeur backend',
    ],
    stack: ['Spring Boot', 'React', 'SQL Server', 'LAPI'],
  },
]

export const clubDay = [
  { time: '06:00', title: 'Accès synchronisés', detail: 'Les tourniquets connaissent les abonnés du jour.', kind: 'access' },
  { time: '08:00', title: 'Rapport envoyé', detail: 'Entrées, ventes et impayés, à la direction.', kind: 'report' },
  { time: '10:00', title: 'Rappel envoyé', detail: 'Un abonnement se termine bientôt.', kind: 'reminder' },
  { time: '14:30', title: 'Identifiants envoyés', detail: 'Le nouvel adhérent se connecte à l’application.', kind: 'login' },
  { time: '19:10', title: 'Entrée refusée', detail: 'Paiement incomplet, l’accueil est prévenu.', kind: 'alert' },
]

export const assets = [
  { code: '100482', name: 'Ordinateur portable', site: 'Bureau 12', result: 'ok' },
  { code: '100517', name: 'Groupe électrogène', site: 'Dépôt A', result: 'ok' },
  { code: '100533', name: 'Imprimante', site: 'Bureau 04', result: 'moved', note: 'Vue : bureau 09' },
  { code: '100561', name: 'Poste à souder', site: 'Atelier', result: 'ok' },
  { code: '100574', name: 'Climatiseur', site: 'Salle réunion', result: 'reform', note: 'Hors service' },
  { code: '100590', name: 'Théodolite', site: 'Dépôt A', result: 'ok' },
]

export const truckPlates = ['48213-A-6', '71906-B-1', '30587-D-8', '95142-A-33', '62078-H-6', '14839-B-72']
