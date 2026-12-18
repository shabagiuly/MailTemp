import type { HideMyEmailAlias } from '../types';

export const ICLOUD_EXPORT_SNIPPET = `// 1. Connectez-vous sur https://www.icloud.com/icloudplus/ (Masquer mon e-mail)
// 2. Ouvrez la console navigateur (Cmd+Option+J sur Mac) et collez ce script :
(async () => {
  const entry = performance.getEntriesByType('resource')
    .map((r) => r.name)
    .find((u) => u.includes('/v1/hme/list') || u.includes('/v2/hme/list'));

  const baseUrl = entry
    ? new URL(entry).origin + new URL(entry).pathname.replace(/\\/hme\\/list.*/, '')
    : 'https://p68-maildomainws.icloud.com/v1';

  const res = await fetch(\`\${baseUrl}/hme/list\${entry ? new URL(entry).search : ''}\`, {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Ouvrez d’abord la liste Masquer mon e-mail sur iCloud.com (' + res.status + ')');
  const data = await res.json();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'icloud-hme-export.json';
  a.click();
  console.log('✅ Export téléchargé :', data?.result?.hmeEmails?.length ?? 0, 'adresses');
})();`;

export function generateBatchExecutionScript(
  aliases: HideMyEmailAlias[],
  dryRun: boolean
): string {
  const toDeactivate = aliases
    .filter((a) => a.queuedAction === 'deactivate' && a.isActive)
    .map((a) => ({ id: a.anonymousId, label: a.label, hme: a.hme }));

  const toReactivate = aliases
    .filter((a) => a.queuedAction === 'reactivate' && !a.isActive)
    .map((a) => ({ id: a.anonymousId, label: a.label, hme: a.hme }));

  const toDelete = aliases
    .filter((a) => a.queuedAction === 'delete')
    .map((a) => ({
      id: a.anonymousId,
      label: a.label,
      hme: a.hme,
      needsDeactivateFirst: a.isActive,
    }));

  const payload = {
    dryRun,
    deactivate: toDeactivate,
    reactivate: toReactivate,
    deleteList: toDelete,
  };

  return `// Script auditable ClairAlias — À exécuter UNIQUEMENT dans votre onglet https://www.icloud.com/icloudplus/
// Aucun identifiant ne quitte votre navigateur : les appels utilisent votre session iCloud locale.
(async () => {
  const CONFIG = ${JSON.stringify(payload, null, 2)};
  const DELAY_MS = 450; // Temporisation anti-limitation Apple
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const urls = performance.getEntriesByType('resource').map((r) => r.name);
  const listReq =
    urls.find((u) => u.includes('/hme/list')) ||
    urls.find((u) => u.includes('maildomainws.icloud.com'));

  if (!listReq && !CONFIG.dryRun) {
    throw new Error('Ouvrez d’abord le panneau « Masquer mon e-mail » sur icloud.com/icloudplus/ pour détecter votre nœud pXX-maildomainws.');
  }

  const parsedUrl = listReq ? new URL(listReq) : null;
  const origin = parsedUrl ? parsedUrl.origin : '';
  const query = parsedUrl ? parsedUrl.search : '';

  // Les actions deactivate/reactivate/delete utilisent toujours /v1/hme/*
  // et Content-Type: text/plain pour rester en requête CORS simple (sans preflight OPTIONS bloqué par Safari).
  async function callHme(endpoint, anonymousId) {
    if (CONFIG.dryRun) {
      console.log('[SIMULATION]', endpoint, anonymousId);
      return { success: true };
    }
    const res = await fetch(\`\${origin}/v1/hme/\${endpoint}\${query}\`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ anonymousId }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || (data && data.success === false)) {
      const msg = data?.error?.errorMessage || ('HTTP ' + res.status);
      throw new Error(\`\${endpoint} (\${msg}) pour \${anonymousId}\`);
    }
    return data;
  }

  console.log(\`Démarrage ClairAlias (dryRun=\${CONFIG.dryRun})\`);
  let ok = 0;
  let ko = 0;

  for (const item of CONFIG.deactivate) {
    try {
      await callHme('deactivate', item.id);
      ok++;
      console.log('Désactivé :', item.label, item.hme);
    } catch (err) {
      ko++;
      console.error('Échec désactivation :', item.label, err.message);
    }
    await sleep(DELAY_MS);
  }

  for (const item of CONFIG.reactivate) {
    try {
      await callHme('reactivate', item.id);
      ok++;
      console.log('Réactivé :', item.label, item.hme);
    } catch (err) {
      ko++;
      console.error('Échec réactivation :', item.label, err.message);
    }
    await sleep(DELAY_MS);
  }

  for (const item of CONFIG.deleteList) {
    try {
      if (item.needsDeactivateFirst) {
        await callHme('deactivate', item.id);
        await sleep(DELAY_MS);
      }
      await callHme('delete', item.id);
      ok++;
      console.log('Supprimé définitivement :', item.label, item.hme);
    } catch (err) {
      ko++;
      console.error('Échec suppression :', item.label, err.message);
    }
    await sleep(DELAY_MS);
  }

  console.log(\`✅ Lot terminé : \${ok} réussie(s), \${ko} échec(s). Rechargez la page iCloud+ pour actualiser la liste.\`);
})();`;
}
