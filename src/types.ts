export type QueuedAction = 'none' | 'deactivate' | 'reactivate' | 'delete';

export type AliasRiskCategory =
  | 'essentiel'
  | 'commerce'
  | 'newsletter'
  | 'essai'
  | 'autre';

export interface HideMyEmailAlias {
  anonymousId: string;
  domain: string;
  hme: string;
  label: string;
  note: string;
  createTimestamp: number;
  isActive: boolean;
  forwardToEmail?: string;
  queuedAction: QueuedAction;
}

export type StatusFilter = 'all' | 'active' | 'inactive' | 'queued';

export type SmartPreset =
  | 'none'
  | 'old_1y'
  | 'trials_promos'
  | 'no_domain'
  | 'duplicate_domains';

export type SortField = 'createTimestamp' | 'label' | 'domain' | 'isActive';
export type SortDirection = 'asc' | 'desc';

export type AppView = 'manager' | 'bridge' | 'security';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}
