import { Router } from 'express';
import { entities } from '../lib/entities.js';

const router = Router();

router.get('/:entity', async (req, res) => {
  try {
    const { order, limit, ...filter } = req.query;
    // If any filter query params (besides order/limit), treat as filter
    const filterKeys = Object.keys(filter);
    if (filterKeys.length) {
      // Coerce boolean/number-ish query values lightly
      const parsed = {};
      for (const [k, v] of Object.entries(filter)) {
        if (v === 'true') parsed[k] = true;
        else if (v === 'false') parsed[k] = false;
        else if (v !== '' && !Number.isNaN(Number(v)) && String(Number(v)) === v) parsed[k] = Number(v);
        else parsed[k] = v;
      }
      const rows = await entities.filter(req.params.entity, parsed, order || '-created_date', limit || 100);
      return res.json(rows);
    }
    const rows = await entities.list(req.params.entity, order || '-created_date', limit || 100);
    res.json(rows);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.post('/:entity/filter', async (req, res) => {
  try {
    const { filter, order, limit } = req.body || {};
    const rows = await entities.filter(req.params.entity, filter || {}, order || '-created_date', limit || 100);
    res.json(rows);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.get('/:entity/:id', async (req, res) => {
  try {
    const row = await entities.get(req.params.entity, req.params.id);
    res.json(row);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.post('/:entity', async (req, res) => {
  try {
    const row = await entities.create(req.params.entity, req.body || {}, req.user?.sub || null);
    res.status(201).json(row);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.post('/:entity/bulk', async (req, res) => {
  try {
    const records = Array.isArray(req.body) ? req.body : req.body?.records || [];
    const rows = await entities.bulkCreate(req.params.entity, records, req.user?.sub || null);
    res.status(201).json(rows);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.patch('/:entity/:id', async (req, res) => {
  try {
    const row = await entities.update(req.params.entity, req.params.id, req.body || {});
    res.json(row);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.put('/:entity/:id', async (req, res) => {
  try {
    const row = await entities.update(req.params.entity, req.params.id, req.body || {});
    res.json(row);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

router.delete('/:entity/:id', async (req, res) => {
  try {
    await entities.delete(req.params.entity, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

export default router;
