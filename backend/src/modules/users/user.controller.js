import env from '../../config/env.js';
import * as service from './user.service.js';

const REFRESH_COOKIE = 'refreshToken';

// httpOnly: JavaScript (and therefore XSS) cannot read it. sameSite=lax: not sent on cross-site POSTs
// (CSRF protection). path: the browser only attaches it to /api/users/* calls, not every request.
// If the Angular app is ever served from a different *site* than the API, this needs sameSite 'none' + secure.
const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'lax',
  path: '/api/users',
};

const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions, maxAge: env.refreshTokenTtlMs });
const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, cookieOptions);

export const register = async (req, res) => {
  const user = await service.register(req.body);
  res.status(201).json(user);
};

export const login = async (req, res) => {
  const { accessToken, refreshToken, user } = await service.login(req.body);
  setRefreshCookie(res, refreshToken);
  res.json({ accessToken, user });
};

export const refresh = async (req, res) => {
  try {
    const { accessToken, refreshToken, user } = await service.refresh(req.cookies?.[REFRESH_COOKIE]);
    setRefreshCookie(res, refreshToken);
    res.json({ accessToken, user });
  } catch (err) {
    clearRefreshCookie(res); // a bad/expired/reused cookie is useless; drop it
    throw err;
  }
};

export const logout = async (req, res) => {
  await service.logout(req.cookies?.[REFRESH_COOKIE]);
  clearRefreshCookie(res);
  res.status(204).end();
};

export const getMe = async (req, res) => {
  res.json(await service.getProfile(req.user.id));
};

export const updateMe = async (req, res) => {
  res.json(await service.updateProfile(req.user.id, req.body));
};
