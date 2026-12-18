import type { AliasRiskCategory, HideMyEmailAlias } from '../types';

const now = Date.now();
const day = 86_400_000;

export const SAMPLE_ALIASES: HideMyEmailAlias[] = [
  {
    anonymousId: 'hme-demo-001',
    domain: 'doctolib.fr',
    hme: 'cadence.sante-04@icloud.com',
    label: 'Doctolib',
    note: 'Compte médical principal',
    createTimestamp: now - 480 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-002',
    domain: 'impots.gouv.fr',
    hme: 'registre.fiscal-71@icloud.com',
    label: 'Impôts.gouv',
    note: 'Déclarations annuelles',
    createTimestamp: now - 620 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-003',
    domain: 'veepee.com',
    hme: 'ventes.privees-19@icloud.com',
    label: 'Veepee',
    note: 'Trop de newsletters quotidiennes',
    createTimestamp: now - 510 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-004',
    domain: 'temu.com',
    hme: 'colis.promo-88@icloud.com',
    label: 'Temu',
    note: 'Commande unique en 2025',
    createTimestamp: now - 410 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-005',
    domain: 'shein.com',
    hme: 'mode.flash-22@icloud.com',
    label: 'Shein',
    note: 'Relances commerciales fréquentes',
    createTimestamp: now - 460 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-006',
    domain: 'adobe.com',
    hme: 'essai.creative-33@icloud.com',
    label: 'Adobe Creative Cloud (essai 7j)',
    note: 'Essai gratuit terminé',
    createTimestamp: now - 390 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-007',
    domain: 'wifi.sncf',
    hme: 'trajet.tgv-15@icloud.com',
    label: 'Portail Wi-Fi TGV Inoui',
    note: 'Accès Wi-Fi à bord',
    createTimestamp: now - 280 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-008',
    domain: 'amazon.fr',
    hme: 'livraison.nord-47@icloud.com',
    label: 'Amazon France',
    note: 'Achats courants et garanties',
    createTimestamp: now - 540 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-009',
    domain: 'sephora.fr',
    hme: 'parfum.atelier-61@icloud.com',
    label: 'Sephora',
    note: 'Carte fidélité + promo',
    createTimestamp: now - 375 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-010',
    domain: 'sephora.fr',
    hme: 'cadeau.hiver-09@icloud.com',
    label: 'Sephora (doublon commande invitée)',
    note: 'Créé par erreur en caisse',
    createTimestamp: now - 210 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-011',
    domain: 'canva.com',
    hme: 'visuel.essai-52@icloud.com',
    label: 'Canva Pro essai gratuit',
    note: 'Annulé avant facturation',
    createTimestamp: now - 430 * day,
    isActive: false,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-012',
    domain: 'substack.com',
    hme: 'veille.tech-12@icloud.com',
    label: 'Substack Newsletter',
    note: 'Abonnement lecture',
    createTimestamp: now - 160 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-013',
    domain: '',
    hme: 'salon.expo-93@icloud.com',
    label: 'Badge Salon VivaTech 2024',
    note: 'Créé manuellement dans Réglages iOS',
    createTimestamp: now - 690 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-014',
    domain: '',
    hme: 'wifi.aeroport-64@icloud.com',
    label: 'Wi-Fi Aéroport Orly',
    note: 'Connexion ponctuelle',
    createTimestamp: now - 445 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-015',
    domain: 'leboncoin.fr',
    hme: 'annonces.maison-28@icloud.com',
    label: 'Leboncoin',
    note: 'Vente meubles',
    createTimestamp: now - 120 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-016',
    domain: 'booking.com',
    hme: 'voyage.ete-76@icloud.com',
    label: 'Booking.com',
    note: 'Réservations hôtels',
    createTimestamp: now - 310 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-017',
    domain: 'asos.com',
    hme: 'vestiaire.promo-41@icloud.com',
    label: 'ASOS',
    note: 'Newsletters soldes',
    createTimestamp: now - 520 * day,
    isActive: false,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-018',
    domain: 'linkedin.com',
    hme: 'reseau.carriere-05@icloud.com',
    label: 'LinkedIn',
    note: 'Profil professionnel',
    createTimestamp: now - 590 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-019',
    domain: 'deliveroo.fr',
    hme: 'repas.soir-84@icloud.com',
    label: 'Deliveroo',
    note: 'Livraison repas',
    createTimestamp: now - 95 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-020',
    domain: 'deliveroo.fr',
    hme: 'repas.codepromo-37@icloud.com',
    label: 'Deliveroo ancien code promo',
    note: 'Doublon inutilisé',
    createTimestamp: now - 490 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-021',
    domain: 'ameli.fr',
    hme: 'courrier.assure-18@icloud.com',
    label: 'Ameli Assurance Maladie',
    note: 'Notifications officielles',
    createTimestamp: now - 640 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-022',
    domain: 'pdfconverter-free.net',
    hme: 'outil.rapide-99@icloud.com',
    label: 'PDF Converter Free (promo)',
    note: 'Inscription forcée pour téléchargement',
    createTimestamp: now - 380 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-023',
    domain: 'courrier-newsletter.info',
    hme: 'livre.blanc-55@icloud.com',
    label: 'Téléchargement livre blanc marketing',
    note: 'Spam quotidien depuis',
    createTimestamp: now - 405 * day,
    isActive: true,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
  {
    anonymousId: 'hme-demo-024',
    domain: 'showroomprive.com',
    hme: 'ventes.matin-67@icloud.com',
    label: 'Showroomprivé',
    note: 'Déjà désactivé sur iOS',
    createTimestamp: now - 605 * day,
    isActive: false,
    forwardToEmail: 'prive@icloud.com',
    queuedAction: 'none',
  },
];

export function classifyAlias(alias: HideMyEmailAlias): AliasRiskCategory {
  const haystack = `${alias.label} ${alias.domain} ${alias.note}`.toLowerCase();
  if (
    /(gouv|ameli|doctolib|banque|bnp|boursorama|revolut|sncf\.connect|edf|engie|orange|free\.fr|assurance)/.test(
      haystack
    )
  ) {
    return 'essentiel';
  }
  if (
    /(essai|trial|free|promo|wifi|badge|salon|concours|livre blanc|pdf)/.test(
      haystack
    )
  ) {
    return 'essai';
  }
  if (/(newsletter|substack|veille|digest|blog)/.test(haystack)) {
    return 'newsletter';
  }
  if (
    /(amazon|veepee|temu|shein|sephora|asos|showroom|leboncoin|deliveroo|booking|fnac|cdiscount)/.test(
      haystack
    )
  ) {
    return 'commerce';
  }
  return 'autre';
}

export const CATEGORY_LABELS: Record<AliasRiskCategory, string> = {
  essentiel: 'Essentiel',
  commerce: 'Commerce',
  newsletter: 'Infolettre',
  essai: 'Essai / Ponctuel',
  autre: 'Autre',
};

export function parseICloudImport(rawText: string): HideMyEmailAlias[] {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Le contenu importé est vide.');
  }

  // Try JSON first (Apple iCloud hme/list shape or flat array)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as unknown;
    let items: unknown[] = [];

    if (Array.isArray(parsed)) {
      items = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (
        obj.result &&
        typeof obj.result === 'object' &&
        Array.isArray((obj.result as Record<string, unknown>).hmeEmails)
      ) {
        items = (obj.result as Record<string, unknown>).hmeEmails as unknown[];
      } else if (Array.isArray(obj.hmeEmails)) {
        items = obj.hmeEmails;
      } else if (Array.isArray(obj.aliases)) {
        items = obj.aliases;
      }
    }

    if (items.length === 0) {
      throw new Error(
        'Aucune adresse trouvée dans ce JSON. Format attendu : export iCloud hme/list (result.hmeEmails) ou tableau JSON.'
      );
    }

    return items.map((raw, idx) => {
      const r = (raw && typeof raw === 'object' ? raw : {}) as Record<
        string,
        unknown
      >;
      const hme = String(r.hme ?? r.email ?? r.address ?? '').trim();
      if (!hme || !hme.includes('@')) {
        throw new Error(`Ligne ${idx + 1} : adresse e-mail d'alias manquante.`);
      }
      const anonymousId = String(
        r.anonymousId ?? r.id ?? `imported-${idx + 1}`
      );
      const label = String(r.label ?? r.name ?? r.origin ?? hme.split('@')[0]);
      const domain = String(r.domain ?? r.origin ?? '').trim();
      const note = String(r.note ?? '').trim();
      const rawTs = Number(r.createTimestamp ?? r.createdAt ?? Date.now());
      const createTimestamp =
        Number.isFinite(rawTs) && rawTs > 0
          ? rawTs < 10_000_000_000
            ? rawTs * 1000
            : rawTs
          : Date.now();
      const isActive =
        typeof r.isActive === 'boolean'
          ? r.isActive
          : String(r.status ?? 'active').toLowerCase() !== 'inactive';

      return {
        anonymousId,
        domain,
        hme,
        label,
        note,
        createTimestamp,
        isActive,
        forwardToEmail:
          typeof r.forwardToEmail === 'string' ? r.forwardToEmail : undefined,
        queuedAction: 'none',
      };
    });
  }

  // Fallback CSV parser (comma or semicolon separated)
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error(
      'Format non reconnu. Collez un JSON iCloud (hme/list) ou un fichier CSV avec en-têtes.'
    );
  }

  const sep = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0]
    .split(sep)
    .map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());

  const hmeIdx = headers.findIndex((h) =>
    ['hme', 'email', 'alias', 'adresse'].includes(h)
  );
  if (hmeIdx === -1) {
    throw new Error(
      'Colonne e-mail introuvable dans le CSV (en-tête attendu : hme, email ou alias).'
    );
  }

  const idIdx = headers.findIndex((h) =>
    ['anonymousid', 'id', 'identifiant'].includes(h)
  );
  const labelIdx = headers.findIndex((h) =>
    ['label', 'libelle', 'libellé', 'nom', 'service'].includes(h)
  );
  const domainIdx = headers.findIndex((h) =>
    ['domain', 'domaine', 'site'].includes(h)
  );
  const noteIdx = headers.findIndex((h) => ['note', 'notes'].includes(h));
  const statusIdx = headers.findIndex((h) =>
    ['isactive', 'active', 'statut', 'status'].includes(h)
  );
  const dateIdx = headers.findIndex((h) =>
    ['createtimestamp', 'date', 'createdat'].includes(h)
  );

  return lines.slice(1).map((line, idx) => {
    const cols = line
      .split(sep)
      .map((c) => c.replace(/^"|"$/g, '').trim());
    const hme = cols[hmeIdx] ?? '';
    if (!hme.includes('@')) {
      throw new Error(`Ligne CSV ${idx + 2} invalide : adresse manquante.`);
    }
    const statusRaw =
      statusIdx >= 0 ? (cols[statusIdx] ?? '').toLowerCase() : 'true';
    const isActive = !['false', '0', 'inactive', 'desactive', 'désactivé'].includes(
      statusRaw
    );
    const parsedDate =
      dateIdx >= 0 && cols[dateIdx] ? Date.parse(cols[dateIdx]) : NaN;

    return {
      anonymousId:
        idIdx >= 0 && cols[idIdx] ? cols[idIdx] : `csv-${idx + 1}`,
      hme,
      label:
        labelIdx >= 0 && cols[labelIdx] ? cols[labelIdx] : hme.split('@')[0],
      domain: domainIdx >= 0 ? cols[domainIdx] ?? '' : '',
      note: noteIdx >= 0 ? cols[noteIdx] ?? '' : '',
      createTimestamp: Number.isFinite(parsedDate) ? parsedDate : Date.now(),
      isActive,
      queuedAction: 'none',
    };
  });
}

export function exportAliasesToCsv(aliases: HideMyEmailAlias[]): string {
  const escapeCell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = [
    'anonymousId',
    'label',
    'hme',
    'domain',
    'isActive',
    'createdAt',
    'note',
    'queuedAction',
  ].join(',');

  const rows = aliases.map((a) =>
    [
      escapeCell(a.anonymousId),
      escapeCell(a.label),
      escapeCell(a.hme),
      escapeCell(a.domain),
      a.isActive ? 'true' : 'false',
      escapeCell(new Date(a.createTimestamp).toISOString()),
      escapeCell(a.note),
      escapeCell(a.queuedAction),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}
