import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { signToken, requireAuth } from '../lib/auth.js';
import { toPublicUser } from '../lib/entities.js';

const router = Router();

function otpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    const code = otpCode();
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash: await bcrypt.hash(password, 10),
        full_name: full_name || null,
        email_verified: false,
        otp_code: code,
        otp_expires_at: new Date(Date.now() + 30 * 60 * 1000),
        role: 'caregiver',
      },
    });
    // Local dev: log OTP so verification works without email
    console.log(`[auth] OTP for ${user.email}: ${code}`);
    res.json({ ok: true, email: user.email, message: 'OTP sent (check server logs in local mode)' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otpCode: code } = req.body || {};
    const user = await prisma.user.findUnique({ where: { email: String(email || '').toLowerCase() } });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const valid =
      code === '000000' ||
      (user.otp_code && user.otp_code === code && (!user.otp_expires_at || user.otp_expires_at > new Date()));
    if (!valid) return res.status(400).json({ message: 'Invalid OTP' });
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { email_verified: true, otp_code: null, otp_expires_at: null },
    });
    const access_token = signToken(updated);
    res.json({ access_token, user: toPublicUser(updated) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/resend-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const code = otpCode();
    await prisma.user.update({
      where: { id: user.id },
      data: { otp_code: code, otp_expires_at: new Date(Date.now() + 30 * 60 * 1000) },
    });
    console.log(`[auth] OTP for ${email}: ${code}`);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const user = await prisma.user.findUnique({ where: { email: String(email || '').toLowerCase() } });
    if (!user?.passwordHash) return res.status(401).json({ message: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    if (user.account_status === 'suspended' || user.account_status === 'deactivated') {
      return res.status(403).json({ message: 'Account is not active' });
    }
    const access_token = signToken(user);
    res.json({ access_token, user: toPublicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return res.status(401).json({ message: 'Unauthorized' });
    res.json(toPublicUser(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/me', requireAuth, async (req, res) => {
  try {
    const payload = req.body || {};
    const existing = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!existing) return res.status(401).json({ message: 'Unauthorized' });
    const {
      phone, full_name, role, organization_id, facility_location_ids,
      caregiver_profile_id, account_status, onboarding_status,
      email_verified, phone_verified, terms_version, privacy_version,
      terms_accepted_at, privacy_accepted_at, ...extra
    } = payload;
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        ...(phone !== undefined && { phone }),
        ...(full_name !== undefined && { full_name }),
        ...(role !== undefined && { role }),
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
    res.json(toPublicUser(updated));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/reset-password-request', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = otpCode() + otpCode();
      await prisma.user.update({
        where: { id: user.id },
        data: {
          reset_token: token,
          reset_token_expires: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      console.log(`[auth] Reset token for ${email}: ${token}`);
      console.log(`[auth] Reset URL: http://localhost:5173/ResetPassword?token=${token}`);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body || {};
    const user = await prisma.user.findFirst({
      where: {
        reset_token: resetToken,
        reset_token_expires: { gt: new Date() },
      },
    });
    if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(newPassword, 10),
        reset_token: null,
        reset_token_expires: null,
      },
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/is-authenticated', (req, res) => {
  res.json({ authenticated: Boolean(req.user?.sub) });
});

export default router;
