/**
 * Local API client: auth, entities, functions, integrations, agents.
 */

const TOKEN_KEY = 'zeypoint_access_token';

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem('token') || null;
  } catch {
    return null;
  }
}

function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('token');
    }
  } catch {}
}

async function request(path, { method = 'GET', body, headers, formData } = {}) {
  const token = getToken();
  const opts = {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  };
  if (formData) {
    opts.body = formData;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err = new Error(data?.message || res.statusText || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function createEntityHandler(name) {
  return {
    list(order = '-created_date', limit = 100) {
      const q = new URLSearchParams({ order: String(order), limit: String(limit) });
      return request(`/api/entities/${name}?${q}`);
    },
    filter(filter = {}, order = '-created_date', limit = 100) {
      return request(`/api/entities/${name}/filter`, {
        method: 'POST',
        body: { filter, order, limit },
      });
    },
    get(id) {
      return request(`/api/entities/${name}/${id}`);
    },
    create(data) {
      return request(`/api/entities/${name}`, { method: 'POST', body: data });
    },
    update(id, data) {
      return request(`/api/entities/${name}/${id}`, { method: 'PATCH', body: data });
    },
    delete(id) {
      return request(`/api/entities/${name}/${id}`, { method: 'DELETE' });
    },
    bulkCreate(records) {
      return request(`/api/entities/${name}/bulk`, { method: 'POST', body: records });
    },
  };
}

const entities = new Proxy(
  {},
  {
    get(_t, prop) {
      if (typeof prop !== 'string') return undefined;
      return createEntityHandler(prop);
    },
  }
);

const auth = {
  setToken,
  getToken,
  async loginViaEmailPassword(email, password) {
    const data = await request('/api/auth/login', { method: 'POST', body: { email, password } });
    if (data?.access_token) setToken(data.access_token);
    return data;
  },
  async register({ email, password, full_name }) {
    return request('/api/auth/register', { method: 'POST', body: { email, password, full_name } });
  },
  async verifyOtp({ email, otpCode }) {
    const data = await request('/api/auth/verify-otp', { method: 'POST', body: { email, otpCode } });
    if (data?.access_token) setToken(data.access_token);
    return data;
  },
  async resendOtp(email) {
    return request('/api/auth/resend-otp', { method: 'POST', body: { email } });
  },
  async me() {
    return request('/api/auth/me');
  },
  async updateMe(payload) {
    return request('/api/auth/me', { method: 'PATCH', body: payload });
  },
  async isAuthenticated() {
    try {
      if (!getToken()) return false;
      await request('/api/auth/me');
      return true;
    } catch {
      return false;
    }
  },
  async resetPasswordRequest(email) {
    return request('/api/auth/reset-password-request', { method: 'POST', body: { email } });
  },
  async resetPassword({ resetToken, newPassword }) {
    return request('/api/auth/reset-password', { method: 'POST', body: { resetToken, newPassword } });
  },
  logout(redirectUrl) {
    setToken(null);
    if (redirectUrl) window.location.href = redirectUrl.startsWith('http') ? '/Login' : redirectUrl;
  },
  redirectToLogin(returnTo) {
    const q = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
    window.location.href = `/Login${q}`;
  },
  loginWithProvider(_provider, returnTo) {
    console.warn('OAuth providers are not configured in local mode');
    this.redirectToLogin(returnTo);
  },
};

const functions = {
  invoke(name, payload = {}) {
    return request(`/api/functions/${name}`, { method: 'POST', body: payload });
  },
};

const integrations = {
  Core: {
    async UploadFile({ file }) {
      const fd = new FormData();
      fd.append('file', file);
      return request('/api/integrations/upload', { method: 'POST', formData: fd });
    },
    async InvokeLLM(payload) {
      return request('/api/integrations/llm', { method: 'POST', body: payload });
    },
  },
};

const agents = {
  async listConversations({ agent_name } = {}) {
    const q = agent_name ? `?agent_name=${encodeURIComponent(agent_name)}` : '';
    return request(`/api/agents/conversations${q}`);
  },
  async createConversation(payload) {
    return request('/api/agents/conversations', { method: 'POST', body: payload });
  },
  async getConversation(id) {
    return request(`/api/agents/conversations/${id}`);
  },
  async updateConversation(id, payload) {
    return request(`/api/agents/conversations/${id}`, { method: 'PATCH', body: payload });
  },
  async addMessage(conversation, message) {
    const id = typeof conversation === 'string' ? conversation : conversation.id;
    return request(`/api/agents/conversations/${id}/messages`, { method: 'POST', body: message });
  },
  subscribeToConversation(id, cb) {
    // Local stub: poll every 3s
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      try {
        const data = await this.getConversation(id);
        cb(data);
      } catch {}
      if (!stopped) setTimeout(tick, 3000);
    };
    tick();
    return () => {
      stopped = true;
    };
  },
};

export const api = {
  auth,
  entities,
  functions,
  integrations,
  agents,
  asServiceRole: {
    entities,
    functions,
  },
};

export default api;
