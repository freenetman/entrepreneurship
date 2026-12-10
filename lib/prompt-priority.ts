// Consent takes precedence while its configuration is loading or a choice is still pending.
// Both clients share this state without persisting any analytics choice or loading a tag.
let analyticsPromptPending = false;

export function setAnalyticsPromptPending(pending: boolean): void {
  analyticsPromptPending = pending;
}

export function isAnalyticsPromptPending(): boolean {
  return analyticsPromptPending;
}
