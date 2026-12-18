import React from 'react';
import { AlertTriangle, CheckCircle2, Lock, Shield, Trash2 } from 'lucide-react';

interface SecurityFeasibilityViewProps {
  onOpenBridge: () => void;
  onClearAllLocalData: () => void;
}

export const SecurityFeasibilityView: React.FC<SecurityFeasibilityViewProps> = ({
  onOpenBridge,
  onClearAllLocalData,
}) => {
  return (
    <div className="space-y-8 max-w-4xl">
      {/* Direct answer to the user's core question */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Est-il possible de créer une app pour gérer « Masquer mon e-mail » en masse sans compromettre vos données ?
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          <strong>Oui, mais pas comme une application classique connectée en continu.</strong> Apple ne propose aucune API publique ni aucun accès OAuth permettant à une application iOS ou web tierce de lire, désactiver ou supprimer vos adresses « Masquer mon e-mail ».
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">
          Toute application tierce qui prétend modifier automatiquement votre compte iCloud depuis son propre serveur vous oblige à lui confier votre mot de passe Apple ID, votre code 2FA ou vos cookies de session (<span className="font-mono text-xs">X-APPLE-WEBAUTH-TOKEN</span>) — ce qui donne un accès complet à vos photos, sauvegardes et e-mails.
        </p>
      </section>

      {/* Two-column comparison: Unsafe vs Zero-Trust */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Approche à éviter absolument
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <strong>Connexion Apple ID sur un serveur tiers :</strong> expose vos identifiants et votre jeton de session complet iCloud.
            </li>
            <li>
              <strong>Extension fermée non auditable :</strong> une extension de navigateur opaque peut lire toutes les pages iCloud.com ou modifier vos réglages à votre insu.
            </li>
            <li>
              <strong>Stockage cloud de vos alias :</strong> révèle l'ensemble des sites et banques où vous possédez un compte.
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Architecture sécurisée de ClairAlias
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <strong>Zéro identifiant Apple demandé :</strong> vous restez authentifié uniquement sur l'onglet officiel <span className="font-mono text-xs">icloud.com</span>.
            </li>
            <li>
              <strong>100 % local dans le navigateur :</strong> votre liste importée reste dans le <span className="font-mono text-xs">localStorage</span> de votre appareil, sans base de données distante.
            </li>
            <li>
              <strong>Script transparent et vérifiable :</strong> vous lisez exactement les appels <span className="font-mono text-xs">hme/deactivate</span> et <span className="font-mono text-xs">hme/delete</span> avant exécution, avec mode simulation par défaut.
            </li>
          </ul>
        </div>
      </div>

      {/* Technical details & Apple internals */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
          <Lock className="w-4 h-4 text-blue-700" />
          Comment fonctionne le protocole iCloud+ en pratique
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="font-mono text-xs text-slate-700">GET /v1/hme/list</div>
            <div className="sm:col-span-2 text-slate-600">
              Renvoie la liste complète de vos alias, leurs libellés, domaines, notes, horodatage et <span className="font-mono text-xs">anonymousId</span>.
            </div>
          </div>
          <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="font-mono text-xs text-slate-700">POST /v1/hme/deactivate</div>
            <div className="sm:col-span-2 text-slate-600">
              Coupe immédiatement la redirection vers votre boîte principale tout en conservant l'adresse en réserve (réactivable à tout moment).
            </div>
          </div>
          <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="font-mono text-xs text-slate-700">POST /v1/hme/delete</div>
            <div className="sm:col-span-2 text-slate-600">
              Supprime définitivement un alias déjà désactivé. Le script généré par ClairAlias désactive automatiquement l'alias avant sa suppression.
            </div>
          </div>
        </div>
      </section>

      {/* Local Data Hygiene & Actions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Contrôle de vos données locales
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Effacez à tout moment les alias importés et l'historique de discussion conservés dans votre navigateur.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearAllLocalData}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Effacer les données locales
          </button>
          <button
            type="button"
            onClick={onOpenBridge}
            className="h-9 px-4 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            Accéder au pont iCloud
          </button>
        </div>
      </section>
    </div>
  );
};
