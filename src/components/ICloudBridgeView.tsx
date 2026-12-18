import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Play,
  Send,
  ShieldCheck,
  Smartphone,
  Terminal,
  Upload,
} from 'lucide-react';
import type { HideMyEmailAlias } from '../types';
import {
  generateBatchExecutionScript,
  ICLOUD_EXPORT_SNIPPET,
} from '../utils/icloudScripts';
import {
  buildBatchPayload,
  generateBatchBookmarklet,
  generateSafariBookmarklet,
  getSafariExtensionFiles,
} from '../utils/safariExtensionKit';

interface ICloudBridgeViewProps {
  aliases: HideMyEmailAlias[];
  onImportText: (raw: string) => void;
  onResetSampleData: () => void;
  onApplyLocalSimulation: () => void;
  importError: string | null;
  importSuccess: string | null;
}

type BridgeTab = 'bookmarklet' | 'extension' | 'manual';

export const ICloudBridgeView: React.FC<ICloudBridgeViewProps> = ({
  aliases,
  onImportText,
  onResetSampleData,
  onApplyLocalSimulation,
  importError,
  importSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<BridgeTab>('bookmarklet');
  const [dryRun, setDryRun] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pastedJson, setPastedJson] = useState('');
  const [selectedExtFile, setSelectedExtFile] = useState('manifest.json');
  const [extensionPushStatus, setExtensionPushStatus] = useState<string | null>(null);

  const appUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://clairalias.app/';

  const queueCounts = useMemo(() => {
    const deactivate = aliases.filter(
      (a) => a.queuedAction === 'deactivate' && a.isActive
    ).length;
    const reactivate = aliases.filter(
      (a) => a.queuedAction === 'reactivate' && !a.isActive
    ).length;
    const remove = aliases.filter((a) => a.queuedAction === 'delete').length;
    return {
      deactivate,
      reactivate,
      remove,
      total: deactivate + reactivate + remove,
    };
  }, [aliases]);

  const bookmarkletHref = useMemo(
    () => generateSafariBookmarklet(appUrl),
    [appUrl]
  );

  const extensionFiles = useMemo(
    () => getSafariExtensionFiles(appUrl),
    [appUrl]
  );

  const currentExtFile =
    extensionFiles.find((f) => f.filename === selectedExtFile) ?? extensionFiles[0];

  const batchScript = useMemo(
    () => generateBatchExecutionScript(aliases, dryRun),
    [aliases, dryRun]
  );

  const batchBookmarkletHref = useMemo(() => {
    if (queueCounts.total === 0) return '';
    return generateBatchBookmarklet(buildBatchPayload(aliases, dryRun));
  }, [aliases, dryRun, queueCounts.total]);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadFile = (filename: string, content: string, mime = 'text/plain') => {
    const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllExtensionFiles = () => {
    extensionFiles.forEach((f, idx) => {
      setTimeout(() => {
        downloadFile(f.filename, f.content);
      }, idx * 140);
    });
  };

  const handlePushBatchToExtension = () => {
    const payload = buildBatchPayload(aliases, dryRun);
    window.postMessage(
      { type: 'CLAIRALIAS_QUEUE_BATCH', payload },
      window.location.origin
    );
    setExtensionPushStatus(
      `Lot de ${queueCounts.total} action(s) envoyé à l'extension Safari (si installée). Ouvrez icloud.com et touchez « Exécuter » dans le menu Safari.`
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Intro + Segmented Method Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Connecter iCloud+ facilement depuis iPhone, iPad ou Mac
            </h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed max-w-3xl">
              Toutes les méthodes ci-dessous lisent vos adresses directement dans votre onglet{' '}
              <span className="font-mono text-xs text-slate-800">icloud.com</span> sans jamais demander votre mot de passe Apple ID. Les données passent uniquement dans votre navigateur (fragment URL <span className="font-mono text-xs">#import=</span> ou stockage local de l'extension).
            </p>
          </div>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Choisir la méthode de connexion iCloud"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookmarklet'}
            onClick={() => setActiveTab('bookmarklet')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'bookmarklet'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Favori Safari iOS (sans Xcode)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'extension'}
            onClick={() => setActiveTab('extension')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'extension'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Extension Safari iOS (kit complet)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'manual'}
            onClick={() => setActiveTab('manual')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'manual'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Import fichier & Console Mac
          </button>
        </div>
      </div>

      {/* TAB 1: One-Tap Safari iOS Bookmarklet */}
      {activeTab === 'bookmarklet' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. Importer vos adresses en 1 touche depuis Safari sur iPhone ou Mac
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Sur iPhone, Safari n'a pas de console développeur. Ce favori spécial exécute la lecture directement sur votre page <span className="font-mono text-xs">icloud.com</span> et rouvre automatiquement ClairAlias avec toutes vos adresses chargées.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-semibold text-slate-900">Étape A — Créer le favori</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sur iPhone : ajoutez cette page en favori dans Safari, puis modifiez son URL en collant le lien copié ci-dessous. Sur Mac : glissez simplement le bouton bleu dans votre barre des favoris.
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-semibold text-slate-900">Étape B — Ouvrir iCloud+</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Allez sur <span className="font-mono">icloud.com/icloudplus/</span> et ouvrez « Masquer mon e-mail » pour voir votre liste.
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-semibold text-slate-900">Étape C — Toucher le favori</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Touchez le favori « Importer dans ClairAlias » : la web app s'ouvre aussitôt avec vos vrais alias prêts à être filtrés.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => copyText(bookmarkletHref, 'bm-import')}
                className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                {copiedId === 'bm-import' ? (
                  <>
                    <Check className="w-4 h-4" />
                    Lien du favori copié (iOS)
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copier le lien du favori iOS
                  </>
                )}
              </button>

              <a
                href={bookmarkletHref}
                onClick={(e) => {
                  e.preventDefault();
                  void copyText(bookmarkletHref, 'bm-import');
                }}
                draggable
                className="h-10 px-4 inline-flex items-center gap-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-grab whitespace-nowrap"
                title="Glissez ce bouton vers la barre des favoris sur Mac, ou cliquez pour copier sur iPhone"
              >
                <Bookmark className="w-3.5 h-3.5 text-blue-700" />
                Importer dans ClairAlias (glisser sur Mac)
              </a>
            </div>
          </section>

          {/* Step 2 Bookmarklet for applying batch */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  2. Appliquer votre lot sur iCloud.com ({queueCounts.total} actions préparées)
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Une fois vos adresses marquées dans le gestionnaire, copiez ce second favori et lancez-le depuis votre onglet <span className="font-mono text-xs">icloud.com</span>.
                </p>
              </div>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setDryRun(true)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dryRun ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Simulation (sûr)
                </button>
                <button
                  type="button"
                  onClick={() => setDryRun(false)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    !dryRun ? 'bg-red-600 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Exécution réelle
                </button>
              </div>
            </div>

            {queueCounts.total === 0 ? (
              <p className="text-xs text-slate-500">
                Sélectionnez d'abord des adresses dans le <strong>Gestionnaire d'alias</strong> et marquez-les à désactiver ou supprimer.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => copyText(batchBookmarkletHref, 'bm-batch')}
                    className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {copiedId === 'bm-batch' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        Favori d'exécution copié
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copier le favori d'exécution ({queueCounts.total})
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onApplyLocalSimulation}
                    className="h-10 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Mettre à jour la liste locale
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  Pensez à remplacer l’URL du second favori dans Safari à chaque nouveau lot (utilisez les appels <span className="font-mono">/v1/hme/*</span> compatibles Safari iOS sans blocage CORS).
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Full iOS Safari Web Extension Kit */}
      {activeTab === 'extension' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <h3 className="text-base font-semibold text-slate-900">
                  Extension Safari iOS & macOS (Manifest V3 prête pour Xcode)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Sur iOS, Apple impose qu'une extension Safari soit packagée dans une application iOS (via Xcode, TestFlight ou l'App Store) : un site web ne peut pas l'installer tout seul. Voici le code source complet et minimaliste de l'extension <strong>ClairAlias</strong>, déjà reliée à cette web app.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadAllExtensionFiles}
                  className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Télécharger les 5 fichiers
                </button>
                {queueCounts.total > 0 && (
                  <button
                    type="button"
                    onClick={handlePushBatchToExtension}
                    className="h-10 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Envoyer le lot à l'extension ({queueCounts.total})
                  </button>
                )}
              </div>
            </div>

            {extensionPushStatus && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
                {extensionPushStatus}
              </div>
            )}

            {/* Quick Xcode conversion command */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900">
                  Commande Mac pour créer le projet iOS Safari en 10 secondes :
                </div>
                <code className="mt-1 block text-xs font-mono text-slate-700 truncate">
                  xcrun safari-web-extension-converter ./clairalias-safari-ext --app-name &quot;ClairAlias&quot;
                </code>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    'xcrun safari-web-extension-converter ./clairalias-safari-ext --app-name "ClairAlias"',
                    'xcrun-cmd'
                  )
                }
                className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
              >
                {copiedId === 'xcrun-cmd' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copier la commande
                  </>
                )}
              </button>
            </div>

            {/* File browser tabs */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
                {extensionFiles.map((f) => (
                  <button
                    key={f.filename}
                    type="button"
                    onClick={() => setSelectedExtFile(f.filename)}
                    className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                      selectedExtFile === f.filename
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    {f.filename}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs text-slate-600">{currentExtFile.description}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(currentExtFile.content, `ext-${currentExtFile.filename}`)
                    }
                    className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
                  >
                    {copiedId === `ext-${currentExtFile.filename}` ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copier
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(currentExtFile.filename, currentExtFile.content)
                    }
                    className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
                  >
                    <Download className="w-3 h-3" />
                    Télécharger
                  </button>
                </div>
              </div>

              <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-96 leading-relaxed">
                <code>{currentExtFile.content}</code>
              </pre>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: File Import & Classic Console Scripts */}
      {activeTab === 'manual' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  1. Extraire et importer un fichier JSON ou CSV
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Collez ce snippet dans la console navigateur sur{' '}
                  <span className="font-mono text-xs">icloud.com/icloudplus/</span> pour télécharger{' '}
                  <span className="font-mono text-xs">icloud-hme-export.json</span>, puis importez-le ici.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(ICLOUD_EXPORT_SNIPPET, 'console-export')}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedId === 'console-export' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Script copié
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    Copier le script d'export
                  </>
                )}
              </button>
            </div>

            <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{ICLOUD_EXPORT_SNIPPET}</code>
            </pre>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-900">
                  Importer votre fichier JSON ou CSV
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" />
                    Choisir icloud-hme-export.json
                    <input
                      type="file"
                      accept=".json,.csv,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={onResetSampleData}
                    className="h-10 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Charger l'exemple (24 alias)
                  </button>
                </div>
                {importError && (
                  <p className="text-xs font-medium text-red-700">{importError}</p>
                )}
                {importSuccess && (
                  <p className="text-xs font-medium text-emerald-700">{importSuccess}</p>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="paste-json"
                  className="block text-sm font-medium text-slate-900"
                >
                  Ou coller le contenu JSON brut
                </label>
                <textarea
                  id="paste-json"
                  rows={3}
                  value={pastedJson}
                  onChange={(e) => setPastedJson(e.target.value)}
                  placeholder='{"result": {"hmeEmails": [...]}}'
                  className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    onImportText(pastedJson);
                    setPastedJson('');
                  }}
                  disabled={!pastedJson.trim()}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <FileJson className="w-3.5 h-3.5" />
                  Importer le JSON collé
                </button>
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  2. Script console d'exécution par lots ({queueCounts.total} actions)
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  <span className="font-mono tabular-nums">{queueCounts.deactivate}</span> à désactiver ·{' '}
                  <span className="font-mono tabular-nums">{queueCounts.reactivate}</span> à réactiver ·{' '}
                  <span className="font-mono tabular-nums">{queueCounts.remove}</span> à supprimer
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDryRun(true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      dryRun ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Simulation (sûr)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDryRun(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !dryRun ? 'bg-red-600 text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Exécution réelle
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => copyText(batchScript, 'console-batch')}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copiedId === 'console-batch' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Script copié
                    </>
                  ) : (
                    <>
                      <Terminal className="w-3.5 h-3.5" />
                      Copier le script
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      dryRun
                        ? 'clairalias-batch-simulation.js'
                        : 'clairalias-batch-icloud.js',
                      batchScript,
                      'application/javascript'
                    )
                  }
                  className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Télécharger .js
                </button>
              </div>
            </div>

            <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed">
              <code>{batchScript}</code>
            </pre>
          </section>
        </div>
      )}
    </div>
  );
};
