import { prisma } from './prisma.js';

const USER_ENTITY = 'User';

function sortKey(order) {
  if (!order) return { field: 'created_date', dir: 'desc' };
  const desc = String(order).startsWith('-');
  const field = desc ? String(order).slice(1) : String(order);
  return { field, dir: desc ? 'desc' : 'asc' };
}

function matchesFilter(record, filter = {}) {
  for (const [key, value] of Object.entries(filter || {})) {
    const actual = record[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if ('$in' in value) {
        if (!value.$in.includes(actual)) return false;
      } else if ('$ne' in value) {
        if (actual === value.$ne) return false;
      } else if ('$gt' in value) {
        if (!(actual > value.$gt)) return false;
      } else if ('$gte' in value) {
        if (!(actual >= value.$gte)) return false;
      } else if ('$lt' in value) {
        if (!(actual < value.$lt)) return false;
      } else if ('$lte' in value) {
        if (!(actual <= value.$lte)) return false;
      } else if ('$contains' in value) {
        if (!String(actual ?? '').includes(String(value.$contains))) return false;
      } else {
        if (JSON.stringify(actual) !== JSON.stringify(value)) return false;
      }
    } else if (actual !== value) {
      return false;
    }
  }
  return true;
}

function compareValues(a, b, dir) {
  const av = a ?? '';
  const bv = b ?? '';
  if (av < bv) return dir === 'asc' ? -1 : 1;
  if (av > bv) return dir === 'asc' ? 1 : -1;
  return 0;
}

function toPublicUser(user) {
  if (!user) return null;
  const { passwordHash, otp_code, otp_expires_at, reset_token, reset_token_expires, data, ...rest } = user;
  return {
    ...rest,
    ...(data && typeof data === 'object' ? data : {}),
    created_date: user.created_date?.toISOString?.() || user.created_date,
    updated_date: user.updated_date?.toISOString?.() || user.updated_date,
  };
}

function rowToRecord(row) {
  const data = row.data && typeof row.data === 'object' ? row.data : {};
  return {
    id: row.id,
    ...data,
    created_by_id: row.created_by_id ?? data.created_by_id ?? null,
    created_date: row.created_date?.toISOString?.() || row.created_date,
    updated_date: row.updated_date?.toISOString?.() || row.updated_date,
  };
}

async function listUsers(filter, order, limit) {
  const users = await prisma.user.findMany({ orderBy: { created_date: 'desc' } });
  let rows = users.map(toPublicUser).filter((u) => matchesFilter(u, filter));
  const { field, dir } = sortKey(order);
  rows.sort((a, b) => compareValues(a[field], b[field], dir));
  if (limit) rows = rows.slice(0, Number(limit));
  return rows;
}

export const entities = {
  async list(entity, order = '-created_date', limit = 100) {
    if (entity === USER_ENTITY) return listUsers({}, order, limit);
    const rows = await prisma.entityRecord.findMany({
      where: { entity },
      orderBy: { created_date: 'desc' },
      take: Math.min(Number(limit) || 100, 2000),
    });
    let records = rows.map(rowToRecord);
    const { field, dir } = sortKey(order);
    records.sort((a, b) => compareValues(a[field], b[field], dir));
    return records;
  },

  async filter(entity, filter = {}, order = '-created_date', limit = 100) {
    if (entity === USER_ENTITY) return listUsers(filter, order, limit);
    const rows = await prisma.entityRecord.findMany({
      where: { entity },
      orderBy: { created_date: 'desc' },
      take: 5000,
    });
    let records = rows.map(rowToRecord).filter((r) => matchesFilter(r, filter));
    const { field, dir } = sortKey(order);
    records.sort((a, b) => compareValues(a[field], b[field], dir));
    if (limit) records = records.slice(0, Number(limit));
    return records;
  },

  async get(entity, id) {
    if (entity === USER_ENTITY) {
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) throw Object.assign(new Error('Not found'), { status: 404 });
      return toPublicUser(user);
    }
    const row = await prisma.entityRecord.findFirst({ where: { id, entity } });
    if (!row) throw Object.assign(new Error('Not found'), { status: 404 });
    return rowToRecord(row);
  },

  async create(entity, payload = {}, userId = null) {
    if (entity === USER_ENTITY) {
      throw Object.assign(new Error('Use auth.register to create users'), { status: 400 });
    }
    const { id: _ignore, created_date: _c, updated_date: _u, ...data } = payload;
    const row = await prisma.entityRecord.create({
      data: {
        entity,
        data,
        created_by_id: userId || payload.created_by_id || null,
      },
    });
    return rowToRecord(row);
  },

  async update(entity, id, payload = {}) {
    if (entity === USER_ENTITY) {
      const existing = await prisma.user.findUnique({ where: { id } });
      if (!existing) throw Object.assign(new Error('Not found'), { status: 404 });
      const {
        email, role, phone, organization_id, facility_location_ids,
        caregiver_profile_id, account_status, onboarding_status,
        email_verified, phone_verified, full_name, terms_version,
        privacy_version, terms_accepted_at, privacy_accepted_at,
        ...extra
      } = payload;
      const updated = await prisma.user.update({
        where: { id },
        data: {
          ...(email !== undefined && { email }),
          ...(full_name !== undefined && { full_name }),
          ...(role !== undefined && { role }),
          ...(phone !== undefined && { phone }),
          ...(organization_id !== undefined && { organization_id }),
          ...(facility_location_ids !== undefined && { facility_location_ids }),
          ...(caregiver_profile_id !== undefined && { caregiver_profile_id }),
          ...(account_status !== undefined && { account_status }),
          ...(onboarding_status !== undefined && { onboarding_status }),
          ...(email_verified !== undefined && { email_verified }),
          ...(phone_verified !== undefined && { phone_verified }),
          ...(terms_version !== undefined && { terms_version }),
          ...(privacy_version !== undefined && { privacy_version }),
          ...(terms_accepted_at !== undefined && { terms_accepted_at: new Date(terms_accepted_at) }),
          ...(privacy_accepted_at !== undefined && { privacy_accepted_at: new Date(privacy_accepted_at) }),
          data: { ...(existing.data || {}), ...extra },
        },
      });
      return toPublicUser(updated);
    }
    const row = await prisma.entityRecord.findFirst({ where: { id, entity } });
    if (!row) throw Object.assign(new Error('Not found'), { status: 404 });
    const prev = row.data && typeof row.data === 'object' ? row.data : {};
    const { id: _i, created_date: _c, updated_date: _u, created_by_id, ...patch } = payload;
    const updated = await prisma.entityRecord.update({
      where: { id },
      data: {
        data: { ...prev, ...patch },
        ...(created_by_id !== undefined && { created_by_id }),
      },
    });
    return rowToRecord(updated);
  },

  async delete(entity, id) {
    if (entity === USER_ENTITY) {
      await prisma.user.delete({ where: { id } });
      return { ok: true };
    }
    const row = await prisma.entityRecord.findFirst({ where: { id, entity } });
    if (!row) throw Object.assign(new Error('Not found'), { status: 404 });
    await prisma.entityRecord.delete({ where: { id } });
    return { ok: true };
  },

  async bulkCreate(entity, records = [], userId = null) {
    const out = [];
    for (const rec of records) {
      out.push(await this.create(entity, rec, userId));
    }
    return out;
  },
};

export { toPublicUser };
