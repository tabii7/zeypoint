import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { authMiddleware } from './lib/auth.js';
import { entities } from './lib/entities.js';
import authRoutes from './routes/auth.js';
import entityRoutes from './routes/entities.js';
import functionRoutes from './routes/functions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(authMiddleware);
app.use('/uploads', express.static(uploadDir));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, stack: 'prisma+postgres', time: new Date().toISOString() });
});

// Compatibility shim for old AuthContext public-settings call
app.get('/api/apps/public/prod/public-settings/by-id/:id', (_req, res) => {
  res.json({
    id: _req.params.id || 'local',
    public_settings: {
      auth_required: false,
      app_name: 'Zeypoint Care Connect',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/entities', entityRoutes);
app.use('/api/functions', functionRoutes);

app.post('/api/integrations/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'file required' });
  const file_url = `/uploads/${req.file.filename}`;
  res.json({ file_url });
});

app.post('/api/integrations/llm', async (req, res) => {
  const prompt = req.body?.prompt || req.body?.message || '';
  res.json({
    response: `(local stub) LLM is not configured. You said: ${String(prompt).slice(0, 200)}`,
  });
});

// Minimal agents API backed by EntityRecord
app.get('/api/agents/conversations', async (req, res) => {
  const agent_name = req.query.agent_name;
  const filter = agent_name ? { agent_name } : {};
  const list = await entities.filter('AgentConversation', filter, '-created_date', 50);
  res.json(list);
});

app.post('/api/agents/conversations', async (req, res) => {
  const created = await entities.create('AgentConversation', {
    agent_name: req.body?.agent_name || 'ai_command_center',
    metadata: req.body?.metadata || {},
    messages: [],
  }, req.user?.sub);
  res.status(201).json(created);
});

app.get('/api/agents/conversations/:id', async (req, res) => {
  try {
    const conv = await entities.get('AgentConversation', req.params.id);
    res.json(conv);
  } catch (err) {
    res.status(404).json({ message: 'Not found' });
  }
});

app.patch('/api/agents/conversations/:id', async (req, res) => {
  try {
    const updated = await entities.update('AgentConversation', req.params.id, req.body || {});
    res.json(updated);
  } catch (err) {
    res.status(404).json({ message: 'Not found' });
  }
});

app.post('/api/agents/conversations/:id/messages', async (req, res) => {
  try {
    const conv = await entities.get('AgentConversation', req.params.id);
    const messages = [...(conv.messages || []), {
      id: `msg_${Date.now()}`,
      role: req.body?.role || 'user',
      content: req.body?.content || '',
      created_at: new Date().toISOString(),
    }];
    // Local stub assistant reply
    if ((req.body?.role || 'user') === 'user') {
      messages.push({
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: 'Local AI agent stub — connect an LLM provider to enable real replies.',
        created_at: new Date().toISOString(),
      });
    }
    const updated = await entities.update('AgentConversation', req.params.id, { messages });
    res.json(updated);
  } catch (err) {
    res.status(404).json({ message: 'Not found' });
  }
});

const port = Number(process.env.PORT || 4001);
app.listen(port, () => {
  console.log(`Zeypoint API listening on http://localhost:${port}`);
});
