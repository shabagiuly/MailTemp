import type { HideMyEmailAlias } from '../types';

export interface BatchPayload {
  version: 1;
  createdAt: string;
  dryRun: boolean;
  deactivate: Array<{ id: string; label: string; hme: string }>;
  reactivate: Array<{ id: string; label: string; hme: string }>;
  deleteList: Array<{
    id: string;
    label: string;
    hme: string;
    needsDeactivateFirst: boolean;
  }>;
}

export function buildBatchPayload(
  aliases: HideMyEmailAlias[],
  dryRun: boolean
): BatchPayload {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    dryRun,
    deactivate: aliases
      .filter((a) => a.queuedAction === 'deactivate' && a.isActive)
      .map((a) => ({ id: a.anonymousId, label: a.label, hme: a.hme })),
    reactivate: aliases
      .filter((a) => a.queuedAction === 'reactivate' && !a.isActive)
      .map((a) => ({ id: a.anonymousId, label: a.label, hme: a.hme })),
    deleteList: aliases
      .filter((a) => a.queuedAction === 'delete')
      .map((a) => ({
        id: a.anonymousId,
        label: a.label,
        hme: a.hme,
        needsDeactivateFirst: a.isActive,
      })),
  };
}

export function encodeBase64UrlUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeBase64UrlUtf8(encoded: string): string {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Generates a one-tap Safari Bookmarklet (works on iOS Safari & macOS Safari without Xcode)
 * that extracts hme/list on icloud.com and opens ClairAlias with #import=<base64url>
 * (URL fragments never leave the browser).
 */
export function generateSafariBookmarklet(appUrl: string): string {
  const cleanUrl = appUrl.split('#')[0].split('?')[0].replace(/index\.html$/, '').replace(/\/$/, '') + '/';
  const code = `(async()=>{try{if(!location.hostname.endsWith('icloud.com')){alert('Ouvrez d\\'abord icloud.com/icloudplus/ (Masquer mon e-mail), puis touchez ce favori.');return;}const urls=performance.getEntriesByType('resource').map(x=>x.name);const r=urls.find(u=>u.includes('/hme/list'))||urls.find(u=>u.includes('maildomainws.icloud.com'));const base=r?new URL(r).origin+new URL(r).pathname.replace(/\\/hme\\/list.*/,'').replace(/(\\/v\\d+).*/,'$1'):'https://p68-maildomainws.icloud.com/v1';const q=r?new URL(r).search:'';const listUrl=r&&r.includes('/hme/list')?r:base+'/hme/list'+q;const res=await fetch(listUrl,{credentials:'include'});if(!res.ok)throw new Error('HTTP '+res.status);const json=await res.json();const list=(json&&json.result&&json.result.hmeEmails)||[];const compact=list.map(x=>({anonymousId:x.anonymousId,hme:x.hme,label:x.label,domain:x.domain||'',note:x.note||'',createTimestamp:x.createTimestamp,isActive:x.isActive}));const bytes=new TextEncoder().encode(JSON.stringify(compact));let bin='';for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);const b64=btoa(bin).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');location.href='${cleanUrl}#import='+b64;}catch(e){alert('Impossible de lire Masquer mon e-mail. Ouvrez bien la liste sur icloud.com/icloudplus/ ('+e.message+')');}})();`;
  return `javascript:${encodeURIComponent(code)}`;
}

/**
 * Generates the second Safari Bookmarklet that runs deactivate/reactivate/delete on icloud.com.
 * Uses /v1/hme/* (even when /hme/list was served from /v2/) and Content-Type: text/plain
 * so Safari sends a CORS simple POST without an OPTIONS preflight that fails with "Load failed".
 */
export function generateBatchBookmarklet(payload: BatchPayload): string {
  const compact = {
    dryRun: payload.dryRun,
    d: payload.deactivate.map((x) => [x.id, x.label]),
    r: payload.reactivate.map((x) => [x.id, x.label]),
    x: payload.deleteList.map((x) => [x.id, x.label, x.needsDeactivateFirst ? 1 : 0]),
  };
  const code = `(async()=>{try{if(!location.hostname.endsWith('icloud.com')){alert('Ouvrez d\\'abord icloud.com/icloudplus/ (Masquer mon e-mail), puis touchez ce favori.');return;}const C=${JSON.stringify(compact)};const s=(ms)=>new Promise(r=>setTimeout(r,ms));const urls=performance.getEntriesByType('resource').map(x=>x.name);const r=urls.find(u=>u.includes('/hme/list'))||urls.find(u=>u.includes('maildomainws.icloud.com'));if(!r&&!C.dryRun){alert('Ouvrez d\\'abord la liste Masquer mon e-mail sur icloud.com/icloudplus/.');return;}const u=r?new URL(r):null;const origin=u?u.origin:'';const q=u?u.search:'';const post=(ep,id,ct)=>fetch(origin+'/v1/hme/'+ep+q,{method:'POST',credentials:'include',headers:{'Content-Type':ct},body:JSON.stringify({anonymousId:id})});const go=async(ep,id)=>{if(C.dryRun)return;let res=await post(ep,id,'text/plain');if(res.status===415)res=await post(ep,id,'application/json');const data=await res.json().catch(()=>null);if(!res.ok||(data&&data.success===false)){const m=(data&&data.error&&data.error.errorMessage)||('HTTP '+res.status);throw new Error(ep+' ('+m+')');}};let ok=0;const errs=[];const run=async(label,fn)=>{try{await fn();ok++;}catch(e){errs.push(label+': '+e.message);}await s(450);};for(const [id,lbl] of C.d){await run(lbl||id,()=>go('deactivate',id));}for(const [id,lbl] of C.r){await run(lbl||id,()=>go('reactivate',id));}for(const [id,lbl,nd] of C.x){await run(lbl||id,async()=>{if(nd){await go('deactivate',id);await s(450);}await go('delete',id);});}const head=(C.dryRun?'[SIMULATION] ':'')+'Terminé : '+ok+' action(s) réussie(s)';alert(errs.length?head+', '+errs.length+' échec(s).\\n'+errs.slice(0,3).join('\\n'):head+'. Rechargez iCloud+.');}catch(e){alert('Erreur : '+e.message);}})();`;
  return `javascript:${encodeURIComponent(code)}`;
}

export interface ExtensionFileSpec {
  filename: string;
  language: 'json' | 'javascript' | 'html' | 'markdown';
  description: string;
  content: string;
}

export function getSafariExtensionFiles(appUrl: string): ExtensionFileSpec[] {
  const cleanUrl = appUrl.split('#')[0].split('?')[0].replace(/index\.html$/, '').replace(/\/$/, '') + '/';
  let cleanOrigin = 'https://clairalias.app';
  try {
    cleanOrigin = new URL(cleanUrl).origin;
  } catch {
    cleanOrigin = appUrl.replace(/\/$/, '');
  }

  const manifestJson = JSON.stringify(
    {
      manifest_version: 3,
      name: 'ClairAlias pour iCloud+',
      version: '1.0.0',
      description:
        'Synchronise localement vos adresses Masquer mon e-mail entre icloud.com et ClairAlias pour les trier, désactiver ou supprimer par lots.',
      permissions: ['activeTab', 'storage'],
      host_permissions: [
        'https://*.icloud.com/*',
        `${cleanOrigin}/*`,
      ],
      action: {
        default_popup: 'popup.html',
        default_title: 'ClairAlias',
      },
      content_scripts: [
        {
          matches: ['https://*.icloud.com/*', `${cleanOrigin}/*`],
          js: ['content.js'],
          run_at: 'document_idle',
        },
      ],
    },
    null,
    2
  );

  const contentJs = `// Exécuté localement sur icloud.com et ClairAlias — aucune donnée envoyée à un serveur tiers.
(() => {
  const CLAIRALIAS_ORIGIN = '${cleanOrigin}';
  const CLAIRALIAS_URL = '${cleanUrl}';

  function detectHmeEndpoint() {
    const urls = performance
      .getEntriesByType('resource')
      .map((r) => r.name);
    const entry =
      urls.find((u) => u.includes('/hme/list')) ||
      urls.find((u) => u.includes('maildomainws.icloud.com'));
    if (!entry) return null;
    const url = new URL(entry);
    return {
      origin: url.origin,
      listUrl: entry.includes('/hme/list') ? entry : \`\${url.origin}/v2/hme/list\${url.search}\`,
      query: url.search,
    };
  }

  async function fetchICloudAliases() {
    const ep = detectHmeEndpoint();
    const listUrl = ep ? ep.listUrl : 'https://p68-maildomainws.icloud.com/v2/hme/list';
    const res = await fetch(listUrl, {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Ouvrez d’abord Masquer mon e-mail sur icloud.com (' + res.status + ')');
    }
    const data = await res.json();
    const emails = data?.result?.hmeEmails || [];
    return emails.map((x) => ({
      anonymousId: x.anonymousId,
      hme: x.hme,
      label: x.label,
      domain: x.domain || '',
      note: x.note || '',
      createTimestamp: x.createTimestamp,
      isActive: x.isActive,
    }));
  }

  async function executeBatchOnICloud(batch) {
    const ep = detectHmeEndpoint();
    if (!ep && !batch.dryRun) {
      throw new Error('Ouvrez la section Masquer mon e-mail sur icloud.com pour détecter votre nœud iCloud.');
    }
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // Les mutations HME utilisent /v1/hme/* avec Content-Type: text/plain pour éviter le preflight CORS sur Safari.
    const callHme = async (action, anonymousId) => {
      if (batch.dryRun) return { simulated: true };
      const res = await fetch(\`\${ep.origin}/v1/hme/\${action}\${ep.query}\`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ anonymousId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || (data && data.success === false)) {
        const msg = data?.error?.errorMessage || ('HTTP ' + res.status);
        throw new Error(\`\${action} (\${msg})\`);
      }
      return data;
    };

    let done = 0;
    for (const item of batch.deactivate || []) {
      await callHme('deactivate', item.id);
      done++;
      await sleep(450);
    }
    for (const item of batch.reactivate || []) {
      await callHme('reactivate', item.id);
      done++;
      await sleep(450);
    }
    for (const item of batch.deleteList || []) {
      if (item.needsDeactivateFirst) {
        await callHme('deactivate', item.id);
        await sleep(450);
      }
      await callHme('delete', item.id);
      done++;
      await sleep(450);
    }
    return { done };
  }

  // Sur ClairAlias : transmet automatiquement les alias en attente depuis browser.storage.local
  if (location.origin === CLAIRALIAS_ORIGIN) {
    browser.storage.local.get(['pendingAliases']).then((store) => {
      if (Array.isArray(store.pendingAliases) && store.pendingAliases.length > 0) {
        window.postMessage(
          { type: 'CLAIRALIAS_IMPORT_HME', payload: store.pendingAliases },
          CLAIRALIAS_ORIGIN
        );
        browser.storage.local.remove('pendingAliases');
      }
    });

    window.addEventListener('message', (event) => {
      if (event.origin !== CLAIRALIAS_ORIGIN) return;
      if (event.data?.type === 'CLAIRALIAS_QUEUE_BATCH' && event.data.payload) {
        browser.storage.local.set({ pendingBatch: event.data.payload });
      }
    });
  }

  browser.runtime.onMessage.addListener((msg) => {
    if (msg?.action === 'EXPORT_TO_CLAIRALIAS') {
      return fetchICloudAliases().then(async (list) => {
        await browser.storage.local.set({ pendingAliases: list });
        return { count: list.length, targetUrl: CLAIRALIAS_URL };
      });
    }
    if (msg?.action === 'RUN_PENDING_BATCH') {
      return browser.storage.local.get(['pendingBatch']).then(async (store) => {
        if (!store.pendingBatch) throw new Error('Aucun lot préparé depuis ClairAlias.');
        const result = await executeBatchOnICloud(store.pendingBatch);
        await browser.storage.local.remove('pendingBatch');
        return result;
      });
    }
    return undefined;
  });
})();`;

  const popupHtml = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ClairAlias Safari</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; width: 300px; margin: 0; padding: 16px; color: #0f172a; background: #f8fafc; }
    h1 { font-size: 16px; margin: 0 0 6px; }
    p { font-size: 12px; color: #475569; line-height: 1.45; margin: 0 0 14px; }
    button { width: 100%; padding: 10px 12px; border-radius: 8px; border: 0; font-size: 13px; font-weight: 600; cursor: pointer; margin-bottom: 8px; }
    .primary { background: #1d4ed8; color: #fff; }
    .secondary { background: #fff; color: #0f172a; border: 1px solid #cbd5e1; }
    #status { font-size: 12px; margin-top: 8px; color: #1e293b; }
  </style>
</head>
<body>
  <h1>ClairAlias</h1>
  <p>Ouvrez icloud.com/icloudplus/ (Masquer mon e-mail), puis choisissez une action locale :</p>
  <button id="btn-export" class="primary">1. Envoyer mes alias vers ClairAlias</button>
  <button id="btn-apply" class="secondary">2. Exécuter le lot préparé sur iCloud</button>
  <div id="status"></div>
  <script src="popup.js"></script>
</body>
</html>`;

  const popupJs = `const statusEl = document.getElementById('status');

async function sendToActiveTab(message) {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.includes('icloud.com')) {
    throw new Error('Ouvrez d’abord un onglet sur icloud.com/icloudplus/');
  }
  return browser.tabs.sendMessage(tab.id, message);
}

document.getElementById('btn-export').addEventListener('click', async () => {
  statusEl.textContent = 'Lecture locale sur iCloud...';
  try {
    const res = await sendToActiveTab({ action: 'EXPORT_TO_CLAIRALIAS' });
    statusEl.textContent = res.count + ' adresses prêtes. Ouverture de ClairAlias...';
    await browser.tabs.create({ url: res.targetUrl });
  } catch (err) {
    statusEl.textContent = err.message;
  }
});

document.getElementById('btn-apply').addEventListener('click', async () => {
  statusEl.textContent = 'Exécution du lot sur iCloud...';
  try {
    const res = await sendToActiveTab({ action: 'RUN_PENDING_BATCH' });
    statusEl.textContent = 'Terminé : ' + res.done + ' action(s) appliquée(s).';
  } catch (err) {
    statusEl.textContent = err.message;
  }
});`;

  const readmeMd = `# Extension Safari iOS & macOS — ClairAlias

## Pourquoi passer par Xcode pour Safari iOS ?
Sur iPhone et iPad, Apple interdit aux sites web d'installer directement une extension Safari : toute extension doit être encapsulée dans une app iOS/macOS via Xcode (ou distribuée via TestFlight / l'App Store).

## Générer l'application Safari iOS en 1 commande sur Mac
1. Placez \`manifest.json\`, \`content.js\`, \`popup.html\` et \`popup.js\` dans un dossier \`clairalias-safari-ext/\`.
2. Exécutez dans le Terminal macOS :
   \`\`\`bash
   xcrun safari-web-extension-converter ./clairalias-safari-ext --app-name "ClairAlias" --bundle-identifier com.clairalias.extension
   \`\`\`
3. Xcode s'ouvre automatiquement : sélectionnez votre iPhone (ou Mac), choisissez votre équipe de signature Apple (gratuite avec un compte Apple personnel), puis lancez **Run**.
4. Sur iPhone : **Réglages > Apps > Safari > Extensions > ClairAlias > Autoriser**.

## Alternative immédiate sans Xcode
Utilisez le **Favori intelligent Safari** fourni dans ClairAlias : il fonctionne dès aujourd'hui sur iPhone et Mac sans rien compiler.`;

  return [
    {
      filename: 'manifest.json',
      language: 'json',
      description: 'Configuration Manifest V3 limitée à icloud.com et ClairAlias.',
      content: manifestJson,
    },
    {
      filename: 'content.js',
      language: 'javascript',
      description: 'Pont local qui lit hme/list et exécute hme/deactivate et hme/delete.',
      content: contentJs,
    },
    {
      filename: 'popup.html',
      language: 'html',
      description: 'Interface tactile du menu d’extension dans Safari iOS.',
      content: popupHtml,
    },
    {
      filename: 'popup.js',
      language: 'javascript',
      description: 'Contrôleur des deux boutons dans le menu Safari.',
      content: popupJs,
    },
    {
      filename: 'README-iOS.md',
      language: 'markdown',
      description: 'Guide xcrun safari-web-extension-converter pour iPhone/iPad.',
      content: readmeMd,
    },
  ];
}
