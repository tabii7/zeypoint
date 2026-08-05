import { api } from '@/api/apiClient';

// Records a sensitive admin action to AuditLog. Best-effort — never blocks the
// calling action. Captures who, when (created_date is auto), what entity, and
// the before/after values plus a reason.
export async function writeAudit({ action, entityType, entityId, before, after, reason }) {
  try {
    const me = await api.auth.me().catch(() => null);
    await api.entities.AuditLog.create({
      actor_id: me?.id || 'unknown',
      actor_name: me?.full_name || me?.email || 'admin',
      actor_role: me?.role || 'admin',
      action,
      entity_type: entityType,
      entity_id: entityId,
      before: before || null,
      after: after || null,
      reason: reason || '',
    });
  } catch {
    /* audit is best-effort */
  }
}