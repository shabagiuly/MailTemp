import React, { useEffect, useState } from 'react';
import {
  FileJson,
  Layers,
  Menu,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { AliasManagerView } from './components/AliasManagerView';
import { ICloudBridgeView } from './components/ICloudBridgeView';
import { PrivacyAssistantDrawer } from './components/PrivacyAssistantDrawer';
import { SecurityFeasibilityView } from './components/SecurityFeasibilityView';
import { parseICloudImport, SAMPLE_ALIASES } from './data/sampleAliases';
import { decodeBase64UrlUtf8 } from './utils/safariExtensionKit';
import type {
  AppView,
  ChatMessage,
  HideMyEmailAlias,
  QueuedAction,
} from './types';

const ALIASES_STORAGE_KEY = 'clairalias_aliases_v1';
const CHAT_STORAGE_KEY = 'clairalias_chat_v1';

const INITIAL_CHAT_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Bonjour. Je peux vous expliquer pourquoi Apple ne permet pas de connexion directe tierce à « Masquer mon e-mail », comment vérifier la sécurité du script local iCloud.com, ou vous aider à classer les domaines de vos alias avant de les désactiver ou supprimer par lots.',
  timestamp: Date.now(),
};

const VIEW_TITLES: Record<AppView, string> = {
  manager: "Gestionnaire d'alias",
  bridge: 'Connexion Safari & iOS',
  security: 'Faisabilité & Sécurité',
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('manager');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [aliases, setAliases] = useState<HideMyEmailAlias[]>(() => {
    try {
      const saved = localStorage.getItem(ALIASES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as HideMyEmailAlias[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to sample aliases
    }
    return SAMPLE_ALIASES;
  });

  const [isSampleMode, setIsSampleMode] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(ALIASES_STORAGE_KEY);
    } catch {
      return true;
    }
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);

  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [modalPasteText, setModalPasteText] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to welcome message
    }
    return [INITIAL_CHAT_MESSAGE];
  });
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (!isSampleMode) {
        localStorage.setItem(ALIASES_STORAGE_KEY, JSON.stringify(aliases));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [aliases, isSampleMode]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatMessages));
    } catch {
      // Ignore storage quota errors
    }
  }, [chatMessages]);

  // Automatic import from Safari Bookmarklet (#import=<base64url>) or Safari Extension (postMessage)
  useEffect(() => {
    const tryImportFromHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#import=')) return;
      const encoded = hash.slice('#import='.length);
      if (!encoded) return;
      try {
        const jsonText = decodeBase64UrlUtf8(encoded);
        const parsed = parseICloudImport(jsonText);
        setAliases(parsed);
        setSelectedIds(new Set());
        setLastSelectedId(null);
        setIsSampleMode(false);
        setActiveView('manager');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        setStatusBanner(
          `${parsed.length} adresse(s) importée(s) automatiquement depuis Safari.`
        );
      } catch (err: unknown) {
        setImportError(
          err instanceof Error
            ? err.message
            : "Impossible de lire les données reçues depuis Safari."
        );
      }
    };

    const handleExtensionMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; payload?: unknown } | null;
      if (data?.type === 'CLAIRALIAS_IMPORT_HME' && Array.isArray(data.payload)) {
        try {
          const parsed = parseICloudImport(JSON.stringify(data.payload));
          setAliases(parsed);
          setSelectedIds(new Set());
          setLastSelectedId(null);
          setIsSampleMode(false);
          setActiveView('manager');
          setStatusBanner(
            `${parsed.length} adresse(s) synchronisée(s) depuis l'extension Safari.`
          );
        } catch {
          // Ignore malformed extension messages
        }
      }
    };

    tryImportFromHash();
    window.addEventListener('hashchange', tryImportFromHash);
    window.addEventListener('message', handleExtensionMessage);
    return () => {
      window.removeEventListener('hashchange', tryImportFromHash);
      window.removeEventListener('message', handleExtensionMessage);
    };
  }, []);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const handleToggleSelect = (
    id: string,
    shiftKey: boolean,
    orderedVisibleIds: string[]
  ) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastSelectedId) {
        const start = orderedVisibleIds.indexOf(lastSelectedId);
        const end = orderedVisibleIds.indexOf(id);
        if (start !== -1 && end !== -1) {
          const [from, to] = start < end ? [start, end] : [end, start];
          for (let i = from; i <= to; i++) {
            next.add(orderedVisibleIds[i]);
          }
          return next;
        }
      }

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setLastSelectedId(id);
  };

  const handleSelectAllVisible = (visibleIds: string[]) => {
    setSelectedIds((prev) => {
      const allSelected =
        visibleIds.length > 0 && visibleIds.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleQueueBatchAction = (ids: string[], action: QueuedAction) => {
    const idSet = new Set(ids);
    setAliases((prev) =>
      prev.map((a) =>
        idSet.has(a.anonymousId) ? { ...a, queuedAction: action } : a
      )
    );
    setIsSampleMode(false);
  };

  const handleApplyLocalSimulation = () => {
    let deactivated = 0;
    let reactivated = 0;
    let deleted = 0;

    setAliases((prev) =>
      prev
        .filter((a) => {
          if (a.queuedAction === 'delete') {
            deleted += 1;
            return false;
          }
          return true;
        })
        .map((a) => {
          if (a.queuedAction === 'deactivate') {
            deactivated += 1;
            return { ...a, isActive: false, queuedAction: 'none' };
          }
          if (a.queuedAction === 'reactivate') {
            reactivated += 1;
            return { ...a, isActive: true, queuedAction: 'none' };
          }
          return a;
        })
    );
    setSelectedIds(new Set());
    setIsSampleMode(false);
    showToast(
      `État local mis à jour : ${deactivated} désactivée(s), ${reactivated} réactivée(s), ${deleted} supprimée(s).`
    );
  };

  const handleImportText = (raw: string) => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = parseICloudImport(raw);
      setAliases(parsed);
      setSelectedIds(new Set());
      setLastSelectedId(null);
      setIsSampleMode(false);
      setImportSuccess(`${parsed.length} adresses importées localement.`);
      setImportModalOpen(false);
      setModalPasteText('');
      setActiveView('manager');
      showToast(`${parsed.length} adresses importées dans votre navigateur.`);
    } catch (err: unknown) {
      setImportError(
        err instanceof Error ? err.message : "Erreur lors de l'importation."
      );
    }
  };

  const handleResetSampleData = () => {
    localStorage.removeItem(ALIASES_STORAGE_KEY);
    setAliases(SAMPLE_ALIASES);
    setSelectedIds(new Set());
    setLastSelectedId(null);
    setIsSampleMode(true);
    setImportError(null);
    setImportSuccess('Jeu d’exemple rechargé (24 adresses).');
    showToast("Jeu d'exemple rechargé.");
  };

  const handleClearAllLocalData = () => {
    localStorage.removeItem(ALIASES_STORAGE_KEY);
    localStorage.removeItem(CHAT_STORAGE_KEY);
    setAliases([]);
    setSelectedIds(new Set());
    setChatMessages([INITIAL_CHAT_MESSAGE]);
    setIsSampleMode(false);
    showToast('Toutes les données locales ont été effacées.');
  };

  const sendMessageToAssistant = async (content: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
        throw new Error(
          "L'assistant IA optionnel nécessite un serveur backend et n'est pas disponible sur un hébergement statique comme GitHub Pages. Toutes les autres fonctions (gestion, filtres, favoris Safari, import/export) fonctionnent à 100 % en local."
        );
      }

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(
          data.error || "Impossible d'obtenir une réponse de l'assistant."
        );
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: Date.now(),
      };
      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      setChatError(
        err instanceof Error
          ? err.message
          : "Erreur de communication avec l'assistant."
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleAskAssistantForSelection = (domainsAndLabels: string[]) => {
    setAssistantOpen(true);
    const prompt = `Voici uniquement les libellés et domaines des ${domainsAndLabels.length} alias que j'ai sélectionnés (sans aucune adresse e-mail). Peux-tu me conseiller lesquels garder, désactiver par prudence, ou supprimer ?\n\n${domainsAndLabels.join('\n')}`;
    void sendMessageToAssistant(prompt);
  };

  const queuedCount = aliases.filter((a) => a.queuedAction !== 'none').length;

  const navItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    {
      id: 'manager',
      label: "Gestionnaire d'alias",
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'bridge',
      label: 'Connexion Safari & iOS',
      icon: <Smartphone className="w-4 h-4" />,
    },
    {
      id: 'security',
      label: 'Faisabilité & Sécurité',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            ClairAlias
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Navigation principale">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.id === 'bridge' && queuedCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-blue-700 font-semibold">
                    {queuedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3 text-xs text-slate-500">
          <div className="space-y-1">
            <div className="font-medium text-slate-800">
              {isSampleMode ? "Jeu d'exemple actif" : 'Inventaire local actif'}
            </div>
            <p className="leading-relaxed">
              Stockage limité à votre navigateur. Aucune donnée envoyée vers un serveur tiers.
            </p>
          </div>
          {isSampleMode && (
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="w-full h-9 px-3 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              Importer mes vrais alias
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-full bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">
                ClairAlias
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg ${
                    activeView === item.id
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar: Breadcrumb + 1-2 Actions */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-medium text-slate-500 hidden sm:inline">
                ClairAlias
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAssistantOpen((o) => !o)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-700" />
              Assistant IA
            </button>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Importer iCloud
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-5">
          {statusBanner && (
            <div
              role="status"
              className="bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg flex items-center justify-between gap-4"
            >
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-slate-300 hover:text-white"
              >
                Fermer
              </button>
            </div>
          )}

          {activeView === 'manager' && (
            <AliasManagerView
              aliases={aliases}
              isSampleMode={isSampleMode}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onSelectAllVisible={handleSelectAllVisible}
              onClearSelection={() => setSelectedIds(new Set())}
              onQueueBatchAction={handleQueueBatchAction}
              onApplyLocalSimulation={handleApplyLocalSimulation}
              onOpenBridge={() => setActiveView('bridge')}
              onOpenImportModal={() => setImportModalOpen(true)}
              onAskAssistantForSelection={handleAskAssistantForSelection}
            />
          )}

          {activeView === 'bridge' && (
            <ICloudBridgeView
              aliases={aliases}
              onImportText={handleImportText}
              onResetSampleData={handleResetSampleData}
              onApplyLocalSimulation={handleApplyLocalSimulation}
              importError={importError}
              importSuccess={importSuccess}
            />
          )}

          {activeView === 'security' && (
            <SecurityFeasibilityView
              onOpenBridge={() => setActiveView('bridge')}
              onClearAllLocalData={handleClearAllLocalData}
            />
          )}
        </main>
      </div>

      {/* Quick Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-modal-title"
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="import-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Importer vos adresses iCloud+
              </h2>
              <button
                type="button"
                onClick={() => {
                  setImportModalOpen(false);
                  setImportError(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Sur iPhone ou Mac, utilisez le Favori Safari ou l'Extension iOS dans l'onglet{' '}
              <button
                type="button"
                onClick={() => {
                  setImportModalOpen(false);
                  setActiveView('bridge');
                }}
                className="text-blue-700 hover:underline font-medium"
              >
                Connexion Safari & iOS
              </button>
              , ou importez directement votre fichier JSON / CSV ci-dessous.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <label className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                Choisir un fichier (.json / .csv)
                <input
                  type="file"
                  accept=".json,.csv,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        handleImportText(reader.result);
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  handleResetSampleData();
                  setImportModalOpen(false);
                }}
                className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Recharger l'exemple (24 alias)
              </button>
            </div>

            <textarea
              rows={5}
              value={modalPasteText}
              onChange={(e) => setModalPasteText(e.target.value)}
              placeholder='Collez ici le JSON iCloud ({"result":{"hmeEmails":[...]}}) ou un CSV...'
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />

            {importError && (
              <p className="text-xs font-medium text-red-700">{importError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setImportModalOpen(false);
                  setImportError(null);
                }}
                className="h-9 px-3.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!modalPasteText.trim()}
                onClick={() => handleImportText(modalPasteText)}
                className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-lg transition-colors"
              >
                <FileJson className="w-3.5 h-3.5" />
                Importer le texte collé
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gemini Privacy & Triage Assistant Drawer */}
      <PrivacyAssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        messages={chatMessages}
        isLoading={chatLoading}
        error={chatError}
        onSendMessage={(msg) => void sendMessageToAssistant(msg)}
        onResetConversation={() => {
          setChatMessages([INITIAL_CHAT_MESSAGE]);
          setChatError(null);
        }}
      />
    </div>
  );
}
