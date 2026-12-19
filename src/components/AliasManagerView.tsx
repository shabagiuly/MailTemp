import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Copy,
  Download,
  PauseCircle,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORY_LABELS, classifyAlias, exportAliasesToCsv } from '../data/sampleAliases';
import type {
  HideMyEmailAlias,
  QueuedAction,
  SmartPreset,
  SortDirection,
  SortField,
  StatusFilter,
} from '../types';

interface AliasManagerViewProps {
  aliases: HideMyEmailAlias[];
  isSampleMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string, shiftKey: boolean, orderedVisibleIds: string[]) => void;
  onSelectAllVisible: (visibleIds: string[]) => void;
  onClearSelection: () => void;
  onQueueBatchAction: (ids: string[], action: QueuedAction) => void;
  onOpenBridge: () => void;
  onOpenImportModal: () => void;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const SORT_OPTIONS: { field: SortField; label: string }[] = [
  { field: 'createTimestamp', label: 'Date de création' },
  { field: 'label', label: 'Service' },
  { field: 'domain', label: 'Domaine' },
  { field: 'isActive', label: 'Statut' },
];

function getSortDirectionLabel(field: SortField, dir: SortDirection): string {
  if (field === 'createTimestamp') {
    return dir === 'desc' ? 'Plus récents d’abord' : 'Plus anciens d’abord';
  }
  if (field === 'isActive') {
    return dir === 'desc' ? 'Actifs d’abord' : 'Désactivés d’abord';
  }
  return dir === 'asc' ? 'A → Z' : 'Z → A';
}

export const AliasManagerView: React.FC<AliasManagerViewProps> = ({
  aliases,
  isSampleMode,
  selectedIds,
  onToggleSelect,
  onSelectAllVisible,
  onClearSelection,
  onQueueBatchAction,
  onOpenBridge,
  onOpenImportModal,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [smartPreset, setSmartPreset] = useState<SmartPreset>('none');
  const [sortField, setSortField] = useState<SortField>('createTimestamp');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const duplicateDomains = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of aliases) {
      const d = a.domain.trim().toLowerCase();
      if (d) counts.set(d, (counts.get(d) ?? 0) + 1);
    }
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([d]) => d)
    );
  }, [aliases]);

  const stats = useMemo(() => {
    const total = aliases.length;
    const active = aliases.filter((a) => a.isActive).length;
    const inactive = total - active;
    const queued = aliases.filter((a) => a.queuedAction !== 'none').length;
    return { total, active, inactive, queued };
  }, [aliases]);

  const filteredAliases = useMemo(() => {
    const q = search.trim().toLowerCase();
    const oneYearAgo = Date.now() - 365 * 86_400_000;

    const list = aliases.filter((a) => {
      if (statusFilter === 'active' && !a.isActive) return false;
      if (statusFilter === 'inactive' && a.isActive) return false;
      if (statusFilter === 'queued' && a.queuedAction === 'none') return false;

      if (smartPreset === 'old_1y' && a.createTimestamp >= oneYearAgo) return false;
      if (smartPreset === 'no_domain' && a.domain.trim() !== '') return false;
      if (
        smartPreset === 'duplicate_domains' &&
        !duplicateDomains.has(a.domain.trim().toLowerCase())
      ) {
        return false;
      }
      if (smartPreset === 'trials_promos') {
        const cat = classifyAlias(a);
        if (cat !== 'essai' && cat !== 'newsletter') return false;
      }

      if (q) {
        const hay = `${a.label} ${a.hme} ${a.domain} ${a.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'createTimestamp') {
        cmp = a.createTimestamp - b.createTimestamp;
      } else if (sortField === 'label') {
        cmp = a.label.localeCompare(b.label, 'fr');
      } else if (sortField === 'domain') {
        cmp = a.domain.localeCompare(b.domain, 'fr');
      } else if (sortField === 'isActive') {
        cmp = Number(a.isActive) - Number(b.isActive);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [aliases, search, statusFilter, smartPreset, sortField, sortDir, duplicateDomains]);

  const visibleIds = useMemo(
    () => filteredAliases.map((a) => a.anonymousId),
    [filteredAliases]
  );

  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'createTimestamp' || field === 'isActive' ? 'desc' : 'asc');
    }
  };

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1500);
    } catch {
      // Fallback for mobile Safari / non-secure contexts
      try {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1500);
      } catch {
        // Ignore if clipboard access is completely unavailable
      }
    }
  };

  const handleDownloadCsv = () => {
    const csv = exportAliasesToCsv(filteredAliases);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clairalias-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const selectedArray = useMemo(() => Array.from(selectedIds), [selectedIds]);
  const selectedQueuedIds = useMemo(
    () =>
      aliases
        .filter((a) => selectedIds.has(a.anonymousId) && a.queuedAction !== 'none')
        .map((a) => a.anonymousId),
    [aliases, selectedIds]
  );
  const allQueuedIds = useMemo(
    () => aliases.filter((a) => a.queuedAction !== 'none').map((a) => a.anonymousId),
    [aliases]
  );

  return (
    <div className="space-y-6">
      {/* Guided 3-step quick start when viewing sample data */}
      {isSampleMode && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Mode démonstration (24 exemples) — Comment utiliser vos vrais alias en 3 étapes
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              1. Récupérez vos adresses via le Favori Safari iOS ou l’Extension Safari · 2. Cochez et marquez vos lots ci-dessous · 3. Appliquez sur iCloud en un geste.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBridge}
            className="h-10 px-4 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Connecter iPhone / Safari
          </button>
        </div>
      )}

      {/* Top KPI Strip - single-elevation flat grid with hairline borders */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Total indexé localement</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {stats.total}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Adresses dans ce navigateur</div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Alias actifs</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {stats.active}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Redirection active</div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Déjà désactivés</div>
          <div className="mt-1 text-2xl font-semibold text-slate-700 font-mono tabular-nums">
            {stats.inactive}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">En pause sur iCloud</div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">File d'actions par lots</div>
          <div className="mt-1 text-2xl font-semibold text-blue-700 font-mono tabular-nums">
            {stats.queued}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {stats.queued > 0 ? (
              <button
                type="button"
                onClick={onOpenBridge}
                className="text-blue-700 hover:underline font-medium"
              >
                Générer le script iCloud →
              </button>
            ) : (
              'Sélectionnez des lignes ci-dessous'
            )}
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un service, un domaine ou une adresse @icloud.com..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented status filter */}
            <div
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Filtrer par statut"
            >
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'active', label: 'Actifs' },
                  { id: 'inactive', label: 'Désactivés' },
                  { id: 'queued', label: `En attente (${stats.queued})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Exporter CSV
            </button>

            <button
              type="button"
              onClick={onOpenImportModal}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              Importer JSON/CSV
            </button>
          </div>
        </div>

        {/* Smart Presets row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Filtres rapides :
          </span>
          {(
            [
              { id: 'none', label: 'Vue complète' },
              { id: 'trials_promos', label: 'Essais & infolettres' },
              { id: 'old_1y', label: 'Créés il y a +1 an' },
              { id: 'duplicate_domains', label: 'Domaines en double' },
              { id: 'no_domain', label: 'Sans domaine associé' },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                setSmartPreset((curr) => (curr === preset.id ? 'none' : preset.id))
              }
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                smartPreset === preset.id
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <span className="ml-auto text-xs text-slate-400 hidden sm:inline">
            Astuce : maintenez Maj (Shift) pour sélectionner une plage de lignes
          </span>
        </div>

        {/* Visual Sort row (visible on mobile and desktop) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Trier par :
          </span>
          {SORT_OPTIONS.map((option) => {
            const isActive = sortField === option.field;
            return (
              <button
                key={option.field}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSort(option.field)}
                className={`px-2.5 py-1 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {option.label}
                {isActive &&
                  (sortDir === 'asc' ? (
                    <ArrowUp className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ArrowDown className="w-3 h-3" aria-hidden="true" />
                  ))}
              </button>
            );
          })}
          <span className="text-xs font-medium text-blue-700 sm:ml-1 whitespace-nowrap">
            · {getSortDirectionLabel(sortField, sortDir)}
          </span>
        </div>
      </div>

      {/* Batch Action Toolbar */}
      {selectedArray.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold font-mono tabular-nums">
              {selectedArray.length}{' '}
              {selectedArray.length > 1 ? 'adresses sélectionnées' : 'adresse sélectionnée'}
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs text-slate-300 hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Tout désélectionner
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onQueueBatchAction(selectedArray, 'deactivate');
                setConfirmDeleteOpen(false);
              }}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
              Désactiver le lot
            </button>

            <button
              type="button"
              onClick={() => {
                onQueueBatchAction(selectedArray, 'reactivate');
                setConfirmDeleteOpen(false);
              }}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Réactiver le lot
            </button>

            {!confirmDeleteOpen ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium bg-red-950/80 hover:bg-red-900 text-red-100 rounded-lg border border-red-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-300" />
                Supprimer le lot
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 bg-red-950 border border-red-700 rounded-lg px-2 py-1">
                <span className="text-xs text-red-100 whitespace-nowrap">
                  Confirmer ({selectedArray.length}) ?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onQueueBatchAction(selectedArray, 'delete');
                    setConfirmDeleteOpen(false);
                  }}
                  className="px-2 py-1 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white rounded whitespace-nowrap"
                >
                  Oui, marquer
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="px-2 py-1 text-xs text-red-200 hover:text-white whitespace-nowrap"
                >
                  Annuler
                </button>
              </div>
            )}

            {selectedQueuedIds.length > 0 && (
              <button
                type="button"
                onClick={() => onQueueBatchAction(selectedQueuedIds, 'none')}
                className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retirer de la file ({selectedQueuedIds.length})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pending batch queue banner */}
      {stats.queued > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-slate-800">
            <span className="font-semibold font-mono tabular-nums">{stats.queued}</span>{' '}
            {stats.queued > 1
              ? 'actions en attente dans votre file locale.'
              : 'action en attente dans votre file locale.'}{' '}
            <span className="text-slate-600">
              Générez le script ou le favori Safari pour les appliquer directement sur iCloud.com.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onQueueBatchAction(allQueuedIds, 'none')}
              className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Vider la file
            </button>
            <button
              type="button"
              onClick={onOpenBridge}
              className="h-9 px-4 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Générer le script iCloud ({stats.queued})
            </button>
          </div>
        </div>
      )}

      {/* High-Density Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredAliases.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-900">
              Aucune adresse ne correspond à vos filtres.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Modifiez votre recherche ou importez un export JSON iCloud pour travailler sur vos propres adresses.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setSmartPreset('none');
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Réinitialiser les filtres
              </button>
              <button
                type="button"
                onClick={onOpenImportModal}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Importer un fichier iCloud
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile compact card list */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredAliases.map((alias) => {
                const isSelected = selectedIds.has(alias.anonymousId);
                const category = classifyAlias(alias);
                const emailCopyKey = `${alias.anonymousId}:hme`;
                const domainCopyKey = `${alias.anonymousId}:domain`;
                const emailCopied = copiedKey === emailCopyKey;
                const domainCopied = copiedKey === domainCopyKey;
                const trimmedLabel = alias.label.trim();
                const isDomainTitle = /^[^\s/]+\.[a-z]{2,}$/i.test(trimmedLabel);
                const domainToCopy =
                  alias.domain.trim() || (isDomainTitle ? trimmedLabel : '');

                return (
                  <div
                    key={alias.anonymousId}
                    className={`px-3.5 py-2.5 space-y-1 transition-colors ${
                      isSelected ? 'bg-blue-50/60' : ''
                    }`}
                  >
                    {/* Row 1: Checkbox + Title (+ domain copy) | Status + Action */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner ${alias.label}`}
                          checked={isSelected}
                          onChange={() =>
                            onToggleSelect(alias.anonymousId, false, visibleIds)
                          }
                          className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                        />
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            onClick={() =>
                              onToggleSelect(alias.anonymousId, false, visibleIds)
                            }
                            className="font-medium text-sm text-slate-900 truncate cursor-pointer"
                          >
                            {alias.label}
                          </span>
                          {domainToCopy && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(domainCopyKey, domainToCopy)
                              }
                              title={`Copier ${domainToCopy}`}
                              aria-label={`Copier le domaine ${domainToCopy}`}
                              className={`p-1 rounded transition-colors shrink-0 ${
                                domainCopied
                                  ? 'text-emerald-600 bg-emerald-50'
                                  : 'text-slate-400 active:text-slate-700 active:bg-slate-100'
                              }`}
                            >
                              {domainCopied ? (
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {alias.isActive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 whitespace-nowrap">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 whitespace-nowrap">
                            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Désactivé
                          </span>
                        )}

                        {alias.queuedAction === 'none' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onQueueBatchAction(
                                [alias.anonymousId],
                                alias.isActive ? 'deactivate' : 'delete'
                              )
                            }
                            className="h-7 px-2.5 text-[11px] font-medium text-slate-700 bg-slate-100 active:bg-slate-200 rounded-md whitespace-nowrap"
                          >
                            {alias.isActive ? 'Désactiver' : 'Supprimer'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onQueueBatchAction([alias.anonymousId], 'none')
                            }
                            className={`h-7 px-2.5 text-[11px] font-semibold rounded-md bg-slate-100 active:bg-slate-200 whitespace-nowrap ${
                              alias.queuedAction === 'delete'
                                ? 'text-red-700'
                                : alias.queuedAction === 'deactivate'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {alias.queuedAction === 'delete' && 'Suppr. ×'}
                            {alias.queuedAction === 'deactivate' && 'Désact. ×'}
                            {alias.queuedAction === 'reactivate' && 'Réact. ×'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Copyable email */}
                    <div className="pl-[26px] flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-slate-600 truncate min-w-0">
                        {alias.hme}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(emailCopyKey, alias.hme)}
                        aria-label={`Copier l'adresse ${alias.hme}`}
                        className={`h-6 px-2 inline-flex items-center gap-1 text-[11px] font-medium rounded border transition-colors shrink-0 whitespace-nowrap ${
                          emailCopied
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-white border-slate-200 text-slate-600 active:bg-slate-100'
                        }`}
                      >
                        {emailCopied ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            Copié
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-slate-400" aria-hidden="true" />
                            Copier
                          </>
                        )}
                      </button>
                    </div>

                    {/* Row 3: Compact metadata + context note */}
                    <div className="pl-[26px] text-[11px] text-slate-500 leading-snug break-words">
                      <span>{CATEGORY_LABELS[category]}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {DATE_FORMATTER.format(alias.createTimestamp)}
                      </span>
                      {alias.note && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-slate-600">{alias.note}</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop high-density table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="w-11 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Tout sélectionner dans la vue"
                      checked={allVisibleSelected}
                      onChange={() => onSelectAllVisible(visibleIds)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                    />
                  </th>
                  <th
                    aria-sort={
                      sortField === 'label'
                        ? sortDir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    className={`px-3 py-3 transition-colors ${
                      sortField === 'label'
                        ? 'bg-blue-50/80 text-blue-800 font-semibold shadow-[inset_0_-2px_0_0_rgb(29,78,216)]'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('label')}
                      className={`inline-flex items-center gap-1 whitespace-nowrap ${
                        sortField === 'label' ? 'text-blue-800' : 'hover:text-slate-900'
                      }`}
                    >
                      Service & contexte
                      {sortField === 'label' ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3">Adresse Masquer mon e-mail</th>
                  <th
                    aria-sort={
                      sortField === 'domain'
                        ? sortDir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    className={`px-3 py-3 transition-colors ${
                      sortField === 'domain'
                        ? 'bg-blue-50/80 text-blue-800 font-semibold shadow-[inset_0_-2px_0_0_rgb(29,78,216)]'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('domain')}
                      className={`inline-flex items-center gap-1 whitespace-nowrap ${
                        sortField === 'domain' ? 'text-blue-800' : 'hover:text-slate-900'
                      }`}
                    >
                      Domaine
                      {sortField === 'domain' ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                  <th
                    aria-sort={
                      sortField === 'createTimestamp'
                        ? sortDir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    className={`px-3 py-3 transition-colors ${
                      sortField === 'createTimestamp'
                        ? 'bg-blue-50/80 text-blue-800 font-semibold shadow-[inset_0_-2px_0_0_rgb(29,78,216)]'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('createTimestamp')}
                      className={`inline-flex items-center gap-1 whitespace-nowrap ${
                        sortField === 'createTimestamp'
                          ? 'text-blue-800'
                          : 'hover:text-slate-900'
                      }`}
                    >
                      Création
                      {sortField === 'createTimestamp' ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                  <th
                    aria-sort={
                      sortField === 'isActive'
                        ? sortDir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    className={`px-3 py-3 transition-colors ${
                      sortField === 'isActive'
                        ? 'bg-blue-50/80 text-blue-800 font-semibold shadow-[inset_0_-2px_0_0_rgb(29,78,216)]'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('isActive')}
                      className={`inline-flex items-center gap-1 whitespace-nowrap ${
                        sortField === 'isActive' ? 'text-blue-800' : 'hover:text-slate-900'
                      }`}
                    >
                      Statut
                      {sortField === 'isActive' ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">File</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAliases.map((alias) => {
                  const isSelected = selectedIds.has(alias.anonymousId);
                  const category = classifyAlias(alias);

                  return (
                    <tr
                      key={alias.anonymousId}
                      className={`transition-colors ${
                        isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-2.5 align-middle">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner ${alias.label}`}
                          checked={isSelected}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSelect(
                              alias.anonymousId,
                              e.shiftKey,
                              visibleIds
                            );
                          }}
                          onChange={() => {}}
                          className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                        />
                      </td>
                      <td
                        className="px-3 py-2.5 align-middle cursor-pointer"
                        onClick={(e) =>
                          onToggleSelect(
                            alias.anonymousId,
                            e.shiftKey,
                            visibleIds
                          )
                        }
                      >
                        <div className="font-medium text-slate-900 leading-snug">
                          {alias.label}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>{CATEGORY_LABELS[category]}</span>
                          {alias.note && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[240px]">
                                {alias.note}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs text-slate-700">
                            {alias.hme}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(`${alias.anonymousId}:hme`, alias.hme)
                            }
                            title="Copier l'adresse"
                            aria-label={`Copier ${alias.hme}`}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                          >
                            {copiedKey === `${alias.anonymousId}:hme` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle text-xs text-slate-600">
                        {alias.domain ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span>{alias.domain}</span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  `${alias.anonymousId}:domain`,
                                  alias.domain
                                )
                              }
                              title="Copier le domaine"
                              aria-label={`Copier ${alias.domain}`}
                              className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                            >
                              {copiedKey === `${alias.anonymousId}:domain` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-middle font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {DATE_FORMATTER.format(alias.createTimestamp)}
                      </td>
                      <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                        {alias.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Désactivé
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 align-middle text-right whitespace-nowrap">
                        {alias.queuedAction === 'none' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onQueueBatchAction(
                                [alias.anonymousId],
                                alias.isActive ? 'deactivate' : 'delete'
                              )
                            }
                            className="text-xs font-medium text-slate-500 hover:text-blue-700 transition-colors"
                          >
                            {alias.isActive ? 'Désactiver' : 'Supprimer'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onQueueBatchAction([alias.anonymousId], 'none')
                            }
                            title="Retirer de la file"
                            className={`text-xs font-semibold hover:underline ${
                              alias.queuedAction === 'delete'
                                ? 'text-red-700'
                                : alias.queuedAction === 'deactivate'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {alias.queuedAction === 'delete' && 'À supprimer ×'}
                            {alias.queuedAction === 'deactivate' && 'À désactiver ×'}
                            {alias.queuedAction === 'reactivate' && 'À réactiver ×'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
};
