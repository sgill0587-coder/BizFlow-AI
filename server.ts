import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { createHmac, randomBytes, timingSafeEqual, createCipheriv, createDecipheriv } from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { generateMp4Video, convertWebmToMp4 } from './server/videoRenderer.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));

// Admin-only signed sessions. Production fails closed if credentials are missing.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const AUTH_ENABLED = Boolean(ADMIN_PASSWORD && SESSION_SECRET);
if (process.env.NODE_ENV === 'production' && !AUTH_ENABLED) throw new Error('ADMIN_PASSWORD and SESSION_SECRET must be configured in production.');
if (AUTH_ENABLED && (ADMIN_PASSWORD.length < 12 || SESSION_SECRET.length < 32)) throw new Error('ADMIN_PASSWORD must be at least 12 characters and SESSION_SECRET at least 32 characters.');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const SESSION_COOKIE = 'vidpulse_admin_session';
// Stateless signed sessions survive Render restarts and work across multiple instances.
function signSession(id: string, expiresAt: number): string {
  return createHmac('sha256', SESSION_SECRET).update(`${id}.${expiresAt}`).digest('hex');
}
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
function getSession(req: express.Request): { id: string; expiresAt: number } | null {
  const raw = (req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(SESSION_COOKIE + '='));
  if (!raw) return null;
  let token: string;
  try {
    token = decodeURIComponent(raw.slice(SESSION_COOKIE.length + 1));
  } catch {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [id, expiryText, signature] = parts;
  const expiresAt = Number(expiryText);
  if (!/^[a-f0-9]{64}$/.test(id) || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return null;
  if (!safeEqual(signature, signSession(id, expiresAt))) return null;
  return { id, expiresAt };
}
app.get('/api/auth/status', (req, res) => {
  if (!AUTH_ENABLED) return res.json({ authEnabled: false, authenticated: true });
  const session = getSession(req);
  if (!session) return res.json({ authEnabled: true, authenticated: false });
  return res.json({ authEnabled: true, authenticated: true });
});
app.post('/api/auth/login', (req, res) => {
  if (!AUTH_ENABLED) return res.json({ success: true });
  const ip = req.ip || req.socket.remoteAddress || 'unknown'; const now = Date.now();
  for (const [attemptIp, entry] of loginAttempts) if (entry.resetAt <= now) loginAttempts.delete(attemptIp);
  const prior = loginAttempts.get(ip);
  if (prior && prior.resetAt > now && prior.count >= 10) return res.status(429).json({ error: 'Too many login attempts. Try again in 15 minutes.' });
  const password = req.body?.password;
  if (typeof password !== 'string' || !safeEqual(password, ADMIN_PASSWORD)) { const entry = prior && prior.resetAt > now ? prior : { count: 0, resetAt: now + 900000 }; entry.count += 1; loginAttempts.set(ip, entry); return res.status(401).json({ error: 'Incorrect password.' }); }
  loginAttempts.delete(ip);
  const id = randomBytes(32).toString('hex');
  const expiresAt = now + SESSION_TTL_MS;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const token = id + '.' + expiresAt + '.' + signSession(id, expiresAt);
  res.setHeader('Set-Cookie', SESSION_COOKIE + '=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (SESSION_TTL_MS / 1000) + secure);
  return res.json({ success: true });
});
app.post('/api/auth/logout', (_req, res) => { res.setHeader('Set-Cookie', SESSION_COOKIE + '=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' + (process.env.NODE_ENV === 'production' ? '; Secure' : '')); return res.json({ success: true }); });
app.use((req, res, next) => {
  if (!AUTH_ENABLED || req.path === '/api/auth/status' || req.path === '/api/auth/login' || req.path === '/api/youtube/oauth2callback') return next();
  const protectedPath = req.path.startsWith('/api/') || req.path === '/exports' || req.path.startsWith('/exports/');
  if (!protectedPath) return next();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (process.env.NODE_ENV === 'production' && !req.headers.origin) return res.status(403).json({ error: 'Request origin is required.' });
    if (req.headers.origin) {
      try {
        const origin = new URL(req.headers.origin);
        if (origin.host !== req.headers.host || (process.env.NODE_ENV === 'production' && origin.protocol !== 'https:')) {
          return res.status(403).json({ error: 'Cross-origin request blocked.' });
        }
      } catch {
        return res.status(403).json({ error: 'Invalid request origin.' });
      }
    }
  }
  if (!getSession(req)) return res.status(401).json({ success: false, error: 'Authentication required.' });
  return next();
});

// YouTube OAuth 2.0. Tokens are encrypted at rest; Render Free's filesystem is ephemeral.
const YOUTUBE_REDIRECT_URI = process.env.YOUTUBE_REDIRECT_URI || 'https://bizflow-ai-dmiq.onrender.com/api/youtube/oauth2callback';
const YOUTUBE_TOKEN_FILE = path.resolve(__dirname, '.youtube_tokens.enc');
const YOUTUBE_STATE_COOKIE = 'vidpulse_youtube_oauth_state';
const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
const youtubeEncryptionKey = SESSION_SECRET
  ? createHmac('sha256', SESSION_SECRET).update('vidpulse-youtube-token-encryption-v1').digest()
  : null;

function readYoutubeTokens(): any | null {
  if (!youtubeEncryptionKey || !fs.existsSync(YOUTUBE_TOKEN_FILE)) return null;
  try {
    const payload = JSON.parse(fs.readFileSync(YOUTUBE_TOKEN_FILE, 'utf8'));
    const decipher = createDecipheriv('aes-256-gcm', youtubeEncryptionKey, Buffer.from(payload.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(payload.tag, 'hex'));
    const clear = Buffer.concat([decipher.update(Buffer.from(payload.data, 'hex')), decipher.final()]);
    return JSON.parse(clear.toString('utf8'));
  } catch {
    return null;
  }
}
function writeYoutubeTokens(tokens: any): void {
  if (!youtubeEncryptionKey) throw new Error('SESSION_SECRET is required to encrypt YouTube credentials.');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', youtubeEncryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokens), 'utf8'), cipher.final()]);
  fs.writeFileSync(YOUTUBE_TOKEN_FILE, JSON.stringify({
    iv: iv.toString('hex'), tag: cipher.getAuthTag().toString('hex'), data: encrypted.toString('hex')
  }), { encoding: 'utf8', mode: 0o600 });
}
function youtubeOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && youtubeEncryptionKey);
}
app.get('/api/youtube/status', (_req, res) => {
  const tokens = readYoutubeTokens();
  res.json({
    configured: youtubeOAuthConfigured(),
    connected: Boolean(tokens?.refresh_token),
    redirectUri: YOUTUBE_REDIRECT_URI,
    storage: 'encrypted-local-ephemeral',
    note: 'Render Free may discard local files on restart or redeploy; this connection is not guaranteed to persist.'
  });
});
app.get('/api/youtube/connect', (req, res) => {
  if (!youtubeOAuthConfigured()) return res.status(503).send('YouTube OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the existing Render service.');
  const state = randomBytes(32).toString('hex');
  const signature = createHmac('sha256', SESSION_SECRET).update(state).digest('hex');
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', YOUTUBE_STATE_COOKIE + '=' + state + '.' + signature + '; HttpOnly; SameSite=Lax; Path=/api/youtube; Max-Age=600' + secure);
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!);
  url.searchParams.set('redirect_uri', YOUTUBE_REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', YOUTUBE_SCOPE);
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('state', state);
  res.redirect(url.toString());
});
app.get('/api/youtube/oauth2callback', async (req, res) => {
  const clearCookie = YOUTUBE_STATE_COOKIE + '=; HttpOnly; SameSite=Lax; Path=/api/youtube; Max-Age=0' + (process.env.NODE_ENV === 'production' ? '; Secure' : '');
  const rawCookie = (req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(YOUTUBE_STATE_COOKIE + '='));
  const cookieValue = rawCookie ? decodeURIComponent(rawCookie.slice(YOUTUBE_STATE_COOKIE.length + 1)) : '';
  const [cookieState, cookieSignature] = cookieValue.split('.');
  const queryState = typeof req.query.state === 'string' ? req.query.state : '';
  const expectedSignature = cookieState ? createHmac('sha256', SESSION_SECRET).update(cookieState).digest('hex') : '';
  if (!queryState || !cookieState || queryState !== cookieState || !safeEqual(cookieSignature || '', expectedSignature)) {
    res.setHeader('Set-Cookie', clearCookie);
    return res.status(400).send('YouTube authorization failed: invalid or expired state. Please try connecting again.');
  }
  res.setHeader('Set-Cookie', clearCookie);
  if (req.query.error) return res.status(400).send('YouTube authorization was cancelled or denied. You can close this page and retry.');
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code || !youtubeOAuthConfigured()) return res.status(400).send('YouTube OAuth code or server configuration is missing.');
  try {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: YOUTUBE_REDIRECT_URI,
        grant_type: 'authorization_code'
      })
    });
    const result: any = await response.json();
    if (!response.ok || !result.access_token) {
      console.error('YouTube OAuth token exchange failed with HTTP', response.status);
      return res.status(502).send('Google token exchange failed. Check OAuth client settings and redirect URI, then retry.');
    }
    const previous = readYoutubeTokens();
    const tokens = {
      access_token: result.access_token,
      refresh_token: result.refresh_token || previous?.refresh_token || null,
      token_type: result.token_type,
      scope: result.scope,
      expiry_date: Date.now() + Number(result.expires_in || 3600) * 1000
    };
    if (!tokens.refresh_token) return res.status(502).send('Google did not return a refresh token. Revoke this app in Google Account permissions and connect again.');
    writeYoutubeTokens(tokens);
    return res.redirect('/?youtube_connected=1');
  } catch (error) {
    console.error('YouTube OAuth callback could not complete:', error instanceof Error ? error.message : 'unknown error');
    return res.status(500).send('YouTube connection could not be saved. Please retry.');
  }
});
app.delete('/api/youtube/disconnect', (_req, res) => {
  try {
    if (fs.existsSync(YOUTUBE_TOKEN_FILE)) fs.unlinkSync(YOUTUBE_TOKEN_FILE);
    return res.json({ success: true, connected: false });
  } catch {
    return res.status(500).json({ success: false, error: 'Could not remove the local YouTube connection.' });
  }
});


// Upload an already-rendered local MP4 to the connected YouTube channel.
// The file name is constrained to the server's exports folder; client paths are never trusted.
app.post('/api/youtube/upload', async (req, res) => {
  const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : '';
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  if (!fileName || path.basename(fileName) !== fileName || !/^[a-zA-Z0-9._-]+\\.mp4$/i.test(fileName)) {
    return res.status(400).json({ error: 'Choose a valid generated MP4 video before uploading.' });
  }
  if (!title || title.length > 100) return res.status(400).json({ error: 'YouTube title must contain 1–100 characters.' });
  if (description.length > 5000) return res.status(400).json({ error: 'YouTube description must be 5,000 characters or fewer.' });

  const filePath = path.join(EXPORTS_DIR, fileName);
  try {
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      return res.status(404).json({ error: 'The generated MP4 is not available on this server. Render the video again, then retry.' });
    }
    const fileStats = fs.statSync(filePath);
    if (fileStats.size <= 0 || fileStats.size > 128 * 1024 * 1024) {
      return res.status(413).json({ error: 'The MP4 must be larger than 0 bytes and no larger than 128 MB for this upload.' });
    }

    const savedTokens = readYoutubeTokens();
    if (!savedTokens?.refresh_token) return res.status(401).json({ error: 'YouTube is not connected. Reconnect your Google/YouTube account in API Diagnostics.' });

    const refreshResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        refresh_token: savedTokens.refresh_token,
        grant_type: 'refresh_token'
      })
    });
    const refreshed: any = await refreshResponse.json();
    if (!refreshResponse.ok || !refreshed.access_token) {
      console.error('YouTube access-token refresh failed with HTTP', refreshResponse.status);
      return res.status(502).json({ error: 'Google could not refresh the YouTube connection. Reconnect your account and try again.' });
    }
    writeYoutubeTokens({
      ...savedTokens,
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token || savedTokens.refresh_token,
      expiry_date: Date.now() + Number(refreshed.expires_in || 3600) * 1000
    });

    const metadata = {
      snippet: { title, description, categoryId: '22' },
      status: { privacyStatus: 'private', selfDeclaredMadeForKids: false }
    };
    const videoBytes = fs.readFileSync(filePath);
    const initiateResponse = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + refreshed.access_token,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(videoBytes.length),
        'X-Upload-Content-Type': 'video/mp4'
      },
      body: JSON.stringify(metadata)
    });
    if (!initiateResponse.ok) {
      const initError: any = await initiateResponse.json().catch(() => ({}));
      console.error('YouTube resumable upload initialization failed with HTTP', initiateResponse.status, initError?.error?.errors?.[0]?.reason || 'unknown reason');
      const message = initiateResponse.status === 403
        ? 'Google denied this upload. Check YouTube Data API access, quota, and whether the OAuth app is allowed to upload videos.'
        : 'YouTube could not start the upload (HTTP ' + initiateResponse.status + '). Please retry.';
      return res.status(initiateResponse.status >= 400 && initiateResponse.status < 500 ? initiateResponse.status : 502).json({ error: message });
    }
    const uploadUrl = initiateResponse.headers.get('location');
    if (!uploadUrl) return res.status(502).json({ error: 'Google did not return a resumable upload URL. Please retry.' });

    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(videoBytes.length)
      },
      body: videoBytes
    });
    const uploadResult: any = await uploadResponse.json().catch(() => ({}));
    if (!uploadResponse.ok || !uploadResult.id) {
      const reason = uploadResult?.error?.errors?.[0]?.reason;
      console.error('YouTube video upload failed with HTTP', uploadResponse.status, reason || 'unknown reason');
      const message = uploadResponse.status === 403
        ? 'Google denied this upload. Check YouTube Data API access, quota, and whether the OAuth app is allowed to upload videos.'
        : 'YouTube upload failed (HTTP ' + uploadResponse.status + '). Please retry after checking the connection and video file.';
      return res.status(uploadResponse.status >= 400 && uploadResponse.status < 500 ? uploadResponse.status : 502).json({ error: message });
    }
    const videoId = String(uploadResult.id);
    return res.json({ success: true, videoId, url: 'https://www.youtube.com/watch?v=' + videoId, privacyStatus: 'private' });
  } catch (error) {
    console.error('YouTube upload could not complete:', error instanceof Error ? error.message : 'unknown error');
    return res.status(500).json({ error: 'The server could not complete the YouTube upload. Please retry.' });
  }
});

// Static directory for generated MP4 video exports
const EXPORTS_DIR = path.resolve(__dirname, 'public', 'exports');
if (!fs.existsSync(EXPORTS_DIR)) {
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
}
app.use(
  '/exports',
  express.static(EXPORTS_DIR, {
    setHeaders: (res, filePath) => {
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
      res.setHeader('Cache-Control', 'public, max-age=3600');
    },
  })
);

// Explicit download endpoint with Content-Disposition attachment header
app.get('/api/download-mp4', (req, res) => {
  const fileParam = req.query.file as string;
  if (!fileParam) {
    return res.status(400).json({ error: 'Missing file query parameter' });
  }
  const safeName = path.basename(fileParam);
  const filePath = path.join(EXPORTS_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video file not found' });
  }
  res.download(filePath, safeName);
});


// Initialize GoogleGenAI server-side with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory / file backed store for persistence
const DATA_FILE = path.resolve(__dirname, 'data_store.json');

interface StoredData {
  videos: any[];
  schedules: any[];
}

function loadData(): StoredData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray(parsed.videos) &&
        Array.isArray(parsed.schedules)
      ) {
        return { videos: parsed.videos, schedules: parsed.schedules };
      }
      console.error('Data file has an invalid structure; starting with an empty store.');
    }
  } catch (err) {
    console.error('Error loading data file:', err);
  }
  return { videos: [], schedules: [] };
}

function saveData(data: StoredData): boolean {
  const tempFile = `${DATA_FILE}.tmp`;
  try {
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), { encoding: 'utf-8', flag: 'w' });
    fs.renameSync(tempFile, DATA_FILE);
    return true;
  } catch (err) {
    console.error('Error saving data file:', err);
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch (cleanupError) {
      console.error('Error cleaning up temporary data file:', cleanupError);
    }
    return false;
  }
}

// Ensure initial data exists
let store = loadData();

// -------------------------------------------------------------
// Gemini API Retry Logic (Exponential Backoff with Jitter)
// -------------------------------------------------------------

interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  label?: string;
}

/**
 * Checks whether an error from the Gemini API is a temporary/transient failure
 * that should be retried (429, 500, 502, 503, 504, high demand).
 * Explicitly DOES NOT retry authentication or client validation errors (400, 401, 403).
 */
function isRetryableGeminiError(error: any): boolean {
  if (!error) return false;

  const status = error.status || error.statusCode || error.code;
  // Requirement 3: Do not retry authentication or client errors
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return false;
  }

  // Requirement 1: Retry temporary errors (429, 500, 502, 503, 504)
  if (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return true;
  }

  const msg = (error.message || '').toLowerCase();

  // Authentication or permanent client error patterns
  if (
    msg.includes('400') ||
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('invalid api key') ||
    msg.includes('api_key_invalid') ||
    msg.includes('unauthenticated') ||
    msg.includes('permission_denied')
  ) {
    return false;
  }

  // High demand, service unavailable, rate limits, timeouts
  if (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('500') ||
    msg.includes('internal') ||
    msg.includes('502') ||
    msg.includes('bad gateway') ||
    msg.includes('504') ||
    msg.includes('gateway timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  ) {
    return true;
  }

  return false;
}

/**
 * Executes a Gemini API call with exponential backoff and randomized jitter.
 * Requirement 2: Maximum 3 retries (attempts 0, 1, 2, 3).
 */
/**
 * Executes a Gemini API call with exponential backoff and randomized jitter.
 * Maximum 3 retries (attempts 0, 1, 2, 3).
 */
async function callGeminiWithRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 1000;
  const maxDelayMs = options.maxDelayMs ?? 6000;
  const label = options.label || 'Gemini API';

  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const shouldRetry = attempt < maxRetries && isRetryableGeminiError(err);

      if (!shouldRetry) {
        break;
      }

      // Exponential backoff with jitter:
      const exponentialDelay = baseDelayMs * Math.pow(2, attempt);
      const jitter = Math.random() * 500;
      const delay = Math.min(maxDelayMs, exponentialDelay + jitter);

      console.warn(
        `[${label}] Temporary error encountered (${err.message || err}). Retrying attempt ${attempt + 1}/${maxRetries} after ${Math.round(delay)}ms...`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Executes a Gemini operation across candidate models with exponential backoff and jitter.
 * Automatically tries fallback models if the primary model experiences high demand (503).
 */
async function callGeminiWithModelFallback<T>(
  operation: (modelName: string) => Promise<T>,
  models: string[] = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'],
  options: RetryOptions = {}
): Promise<T> {
  const maxRetriesPerModel = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 800;
  const maxDelayMs = options.maxDelayMs ?? 3500;
  const label = options.label || 'Gemini API';

  let lastError: any;

  for (const model of models) {
    for (let attempt = 0; attempt <= maxRetriesPerModel; attempt++) {
      try {
        return await operation(model);
      } catch (err: any) {
        lastError = err;
        const isTemporary = isRetryableGeminiError(err);
        if (!isTemporary) {
          // Authentication or client validation errors should not be retried or hopped
          throw err;
        }

        if (attempt < maxRetriesPerModel) {
          const exponentialDelay = baseDelayMs * Math.pow(2, attempt);
          const jitter = Math.random() * 400;
          const delay = Math.min(maxDelayMs, exponentialDelay + jitter);
          console.warn(
            `[${label}] Temporary error on ${model} (${err.message || err}). Retrying attempt ${attempt + 1}/${maxRetriesPerModel} in ${Math.round(delay)}ms...`
          );
          await new Promise((r) => setTimeout(r, delay));
        } else {
          console.warn(
            `[${label}] Model ${model} reached max retries (${maxRetriesPerModel + 1} attempts), trying alternative candidate model if available...`
          );
        }
      }
    }
  }

  throw lastError;
}

/**
 * Formats a friendly error payload for the frontend with HTTP status,
 * isTemporary flag, and helpful recovery instructions.
 */
function formatGeminiErrorResponse(error: any) {
  const isTemp = isRetryableGeminiError(error);
  const msg = error?.message || 'Gemini API request failed.';

  if (
    msg.includes('503') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded')
  ) {
    return {
      status: 503,
      isTemporary: true,
      friendlyMessage:
        'The Gemini AI model is currently experiencing high demand upstream. We attempted automatic retries and model fallbacks, but Google’s service remains busy. Your topic and settings are preserved below—please tap Retry.',
      originalMessage: 'Upstream AI service is temporarily unavailable (HTTP 503).',
    };
  }

  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      isTemporary: true,
      friendlyMessage:
        'AI rate limit temporarily reached. We retried automatically, but the quota is currently full. Please wait a few moments and tap Retry.',
      originalMessage: 'AI rate limit reached (HTTP 429).',
    };
  }

  if (
    msg.includes('400') ||
    msg.includes('401') ||
    msg.includes('API_KEY') ||
    msg.includes('unauthenticated')
  ) {
    return {
      status: 401,
      isTemporary: false,
      friendlyMessage:
        'Gemini API authentication issue. Please verify that your API key is correctly configured in Settings > Secrets.',
      originalMessage: 'AI provider authentication failed. Check server configuration.',
    };
  }

  return {
    status: isTemp ? 503 : 500,
    isTemporary: isTemp,
    friendlyMessage: isTemp
      ? 'The AI service is temporarily unavailable. Your topic and settings are preserved below—please tap Retry.'
      : 'Failed to generate content with Gemini. Please try a different topic or prompt.',
    originalMessage: 'AI content generation failed. See server logs for details.',
  };
}

// -------------------------------------------------------------
// Gemini JSON parsing and output validation
// -------------------------------------------------------------

function invalidGeminiOutput(message: string): Error {
  const error: any = new Error(message);
  error.status = 502;
  return error;
}

function parseGeminiJson(responseText: string | undefined, label: string): any {
  if (typeof responseText !== 'string' || responseText.trim().length === 0) {
    throw invalidGeminiOutput(`${label} returned an empty response. Please retry.`);
  }

  const cleaned = responseText.trim()
    .replace(/^\x60{3}(?:json)?\s*/i, '')
    .replace(/\s*\x60{3}$/i, '');

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw invalidGeminiOutput(`${label} returned invalid JSON. Please retry.`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw invalidGeminiOutput(`${label} returned an unexpected response shape. Please retry.`);
  }
  return parsed;
}

function requireNonEmptyString(value: unknown, field: string): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw invalidGeminiOutput(`Generated response is missing required field: ${field}.`);
  }
}

function buildLocalFallbackVideo(topic: string, channelId: string, targetDurationSec: number): any {
  const isIndia = channelId === 'instagram-india';
  const characterName = isIndia ? 'Kabir' : 'Alex';
  const narrationLines = isIndia
    ? [
        'Socho, ' + topic + ' ko samajhne ka ek simple tareeka hai.',
        'Sabse pehle, is topic se judi asli problem ko pehchaano.',
        'Phir samjho ki basic process ya mechanism kaise kaam karta hai.',
        'Bina reliable source ke kisi number ko fact mat samjho.',
        'Ek chhota practical step chuno aur uska result track karo.',
        'Aaj hi try karo. Aise simple explainers ke liye follow karo.'
      ]
    : [
        'Here is a simple way to understand ' + topic + '.',
        'First, identify the real problem this topic is about.',
        'Look at the incentives and decisions driving the story.',
        'Then understand the basic process behind how it works.',
        'Separate verified facts from claims that need a source.',
        'Choose one practical lesson and consider its trade-offs.',
        'Follow for more clear, fact-checked business explainers.'
      ];
  const poses = ['hook_shocked', 'problem_concerned', 'explaining_insight', 'chart_pointing', 'thinking_rule', 'celebrating_growth', 'cta_thumbsup'];
  const emotions = ['curious', 'concerned', 'focused', 'analytical', 'thoughtful', 'confident', 'friendly'];
  const highlights = isIndia
    ? ['Simple breakdown', 'Asli problem', 'Kaise kaam karta hai', 'Facts verify karo', 'Ek practical step', 'Aaj hi try karo']
    : ['Simple breakdown', 'Find the problem', 'Follow the incentives', 'Understand the process', 'Verify the facts', 'Apply the lesson', 'Follow for more'];
  const scenes = narrationLines.map((narration, index) => ({
    sceneNumber: index + 1,
    startSec: Math.round(index * targetDurationSec / narrationLines.length),
    endSec: Math.round((index + 1) * targetDurationSec / narrationLines.length),
    characterPose: poses[index],
    characterEmotion: emotions[index],
    visualDescription: 'Vertical 9:16 business explainer. ' + characterName + ' presents "' + topic + '" using clean icons and simple motion graphics. Do not show fabricated statistics.',
    narration,
    captionHighlight: highlights[index],
    metricCallout: index === 3 ? 'Verify the source' : 'Practical explainer'
  }));
  return {
    title: (isIndia ? 'Samjho: ' : 'Understand: ') + topic,
    hook: narrationLines[0],
    characterName,
    scenes,
    description: (isIndia ? 'Is topic ka simple breakdown: ' : 'A simple breakdown of: ') + topic + '. Backup draft generated because AI service was temporarily unavailable. Verify topic-specific facts before publishing.',
    hashtags: isIndia
      ? ['#BusinessHindi', '#Hinglish', '#BusinessTips', '#LearnFinance', '#StartupIndia', '#ReelsIndia']
      : ['#Business', '#Entrepreneurship', '#MoneyTips', '#BusinessEducation', '#YouTubeShorts', '#PersonalFinance'],
    keyTakeaway: isIndia
      ? 'Topic samjho, facts verify karo, aur ek practical step lo.'
      : 'Understand the topic, verify the facts, and take one practical step.',
    estimatedDurationSec: targetDurationSec,
    channel: channelId
  };
}

function validateGeneratedVideo(data: any, channelId: string, targetDurationSec: number): void {
  for (const field of ['title', 'hook', 'description', 'keyTakeaway']) {
    requireNonEmptyString(data[field], field);
  }
  if (data.channel !== undefined && data.channel !== channelId) {
    throw invalidGeminiOutput('Generated script channel does not match the requested channel. Please retry.');
  }
  const minScenes = channelId === 'youtube-usa' ? 7 : 5;
  const maxScenes = channelId === 'youtube-usa' ? 7 : 7;
  if (!Array.isArray(data.scenes) || data.scenes.length < minScenes || data.scenes.length > maxScenes) {
    throw invalidGeminiOutput(channelId === 'youtube-usa'
      ? 'YouTube Shorts scripts must contain exactly 7 fast-paced scenes. Please retry.'
      : 'Instagram scripts must contain between 5 and 7 scenes. Please retry.');
  }
  if (!Array.isArray(data.hashtags) || data.hashtags.length < 6 || data.hashtags.length > 10 ||
      data.hashtags.some((tag: unknown) => typeof tag !== 'string' || !tag.trim())) {
    throw invalidGeminiOutput('Generated script must contain 6 to 10 valid hashtags. Please retry.');
  }

  const expectedCharacter = channelId === 'instagram-india' ? 'Kabir' : 'Alex';
  if (data.characterName !== undefined && data.characterName !== expectedCharacter) {
    throw invalidGeminiOutput('Generated character does not match the selected channel. Please retry.');
  }
  const allowedPoses = ['hook_shocked', 'problem_concerned', 'explaining_insight', 'chart_pointing', 'celebrating_growth', 'thinking_rule', 'cta_thumbsup'];
  let previousEnd = 0;
  for (const [index, scene] of data.scenes.entries()) {
    if (!scene || typeof scene !== 'object' || Array.isArray(scene) ||
        scene.sceneNumber !== index + 1 ||
        !Number.isFinite(scene.startSec) || !Number.isFinite(scene.endSec) ||
        scene.startSec < 0 || scene.endSec <= scene.startSec ||
        Math.abs(scene.startSec - previousEnd) > 0.25 ||
        scene.endSec > targetDurationSec + 0.75) {
      throw invalidGeminiOutput(`Generated scene ${index + 1} has invalid or non-sequential timing. Please retry.`);
    }
    if (!allowedPoses.includes(scene.characterPose)) {
      throw invalidGeminiOutput(`Generated scene ${index + 1} has an unsupported character pose. Please retry.`);
    }
    for (const field of ['visualDescription', 'narration', 'captionHighlight']) {
      requireNonEmptyString(scene[field], `scenes[${index}].${field}`);
    }
    const spokenWords = scene.narration.trim().split(/\\s+/).length;
    const sceneDuration = scene.endSec - scene.startSec;
    if (spokenWords > Math.ceil(sceneDuration * 3.6) + 2) {
      throw invalidGeminiOutput(`Generated scene ${index + 1} has too much narration for its duration. Please retry.`);
    }
    previousEnd = scene.endSec;
  }

  if (Math.abs(previousEnd - targetDurationSec) > 0.75) {
    throw invalidGeminiOutput('Generated scene timings do not match the requested video duration. Please retry.');
  }
  if (data.estimatedDurationSec !== undefined &&
      (!Number.isFinite(data.estimatedDurationSec) || Math.abs(data.estimatedDurationSec - targetDurationSec) > 1)) {
    throw invalidGeminiOutput('Generated duration metadata does not match the requested video duration. Please retry.');
  }
  data.channel = channelId;
  data.estimatedDurationSec = targetDurationSec;
}

function validateGeneratedHooks(data: any): any[] {
  if (!Array.isArray(data.hooks) || data.hooks.length !== 5) {
    throw invalidGeminiOutput('Hook Lab must return exactly 5 hook options. Please retry.');
  }
  const allowedTypes = ['negative_threat', 'curiosity_gap', 'contrarian', 'data_shock', 'story_loop'];
  data.hooks.forEach((hook: any, index: number) => {
    if (!hook || typeof hook !== 'object' || Array.isArray(hook)) {
      throw invalidGeminiOutput(`Generated hook ${index + 1} is invalid. Please retry.`);
    }
    for (const field of ['id', 'formulaName', 'hookText', 'whyItWorks']) {
      requireNonEmptyString(hook[field], `hooks[${index}].${field}`);
    }
    if (!allowedTypes.includes(hook.formulaType) ||
        !Number.isFinite(hook.retentionScore) || hook.retentionScore < 1 || hook.retentionScore > 100) {
      throw invalidGeminiOutput(`Generated hook ${index + 1} has invalid formula metadata. Please retry.`);
    }
  });
  return data.hooks;
}

function validateGeneratedIdeas(data: any, count: number): any[] {
  if (!Array.isArray(data.ideas) || data.ideas.length !== count) {
    throw invalidGeminiOutput(`Idea generator must return exactly ${count} ideas. Please retry.`);
  }
  data.ideas.forEach((idea: any, index: number) => {
    if (!idea || typeof idea !== 'object' || Array.isArray(idea)) {
      throw invalidGeminiOutput(`Generated idea ${index + 1} is invalid. Please retry.`);
    }
    for (const field of ['id', 'title', 'category', 'angle', 'targetAudience', 'hookSample', 'estimatedViewsTier']) {
      requireNonEmptyString(idea[field], `ideas[${index}].${field}`);
    }
  });
  return data.ideas;
}

// -------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------

// 1. Generate Video Content (Script, Scenes, Captions, Metadata)
app.post('/api/generate-content', async (req, res) => {
  try {
    const {
      channelId, // 'instagram-india' | 'youtube-usa'
      topic,
      category,
      tone,
      targetDurationSec = 35,
    } = req.body || {};

    if (typeof topic !== 'string' || topic.trim().length === 0 || topic.length > 300) {
      return res.status(400).json({ error: 'Topic is required and must be 300 characters or fewer.' });
    }
    if (!['instagram-india', 'youtube-usa'].includes(channelId)) {
      return res.status(400).json({ error: 'A supported channelId is required.' });
    }
    if (!Number.isInteger(targetDurationSec) || targetDurationSec < 30 || targetDurationSec > 45) {
      return res.status(400).json({ error: 'Target duration must be a whole number between 30 and 45 seconds.' });
    }
    if (category !== undefined && (typeof category !== 'string' || category.length > 80)) {
      return res.status(400).json({ error: 'Category must be 80 characters or fewer.' });
    }
    if (tone !== undefined && (typeof tone !== 'string' || tone.length > 80)) {
      return res.status(400).json({ error: 'Tone must be 80 characters or fewer.' });
    }

    const safeTopic = topic.trim();
    const isIndia = channelId === 'instagram-india';

    const characterName = isIndia ? 'Kabir' : 'Alex';

    const systemInstruction = isIndia
      ? `You are a viral Instagram Reel storyboard director and finance educator for Indian viewers.
Your videos star "Kabir", a charismatic, sharp-dressed Indian creator wearing a modern indigo Nehru vest.
Your scripts are spoken in authentic, engaging, conversational HINGLISH (natural blend of Hindi and English written in Latin script, as spoken by top Indian creators like Sharan Hegde or Raj Shamani).
Key rules for Instagram India:
- Must use Indian Rupee examples (₹, Lakhs, Crores, e.g., ₹5,000/month, ₹10 Lakh, ₹8,000 Crore).
- Use Indian companies, apps, systems, and relatable examples only when relevant to the topic; do not force brand mentions.
- Use ₹ and Indian number conventions (thousand, lakh, crore) accurately.
- Speak natural, contemporary Hinglish in Latin script; avoid stiff translations, excessive filler, and switching into long formal Hindi.
- Total target video duration: ${targetDurationSec} seconds. Write narration that can be spoken clearly at a brisk but natural pace; aim for roughly 2.2–3 words per second, with short sentences and breathing room.
- Build a clear story: surprising hook, relatable problem, simple mechanism, credible proof/example, practical takeaway, and concise CTA.
- Never invent statistics, revenue, dates, founder quotes, or causal claims. If a figure is uncertain or illustrative, label it as an example rather than a fact. Do not promise returns or present personalized financial advice.
- Every scene must advance the story with one main spoken idea; avoid repeating the hook or takeaway.
- Must provide 5 to 7 sequential scenes featuring Kabir with explicit animated character poses ('hook_shocked', 'problem_concerned', 'explaining_insight', 'chart_pointing', 'celebrating_growth', 'thinking_rule', 'cta_thumbsup').`
      : `You are an elite YouTube Shorts storyboard director and financial storyteller for American viewers.
Your videos star "Alex", an ambitious, fast-talking American tech & business entrepreneur in a modern blazer.
Your scripts are spoken in natural, punchy, conversational AMERICAN ENGLISH.
Create a HYBRID style: viral short-form pacing combined with credible, polished business-documentary storytelling.
Key rules for YouTube Shorts USA:
- Must use US Dollar examples ($, e.g., $500/month, $50,000, $1 Million, $1.50).
- Use US companies and dollar examples only when relevant; do not force brand mentions or outdated references.
- Use a sharp, specific 1-second opening hook; no greeting or setup.
- Keep narration punchy and conversational at roughly 2.8–3.4 words per second, with short spoken phrases and no dead air.
- Build a retention arc: hook, surprising twist, relatable problem, how the business model works, a defensible example, one practical takeaway, and a memorable CTA.
- Make every scene deliver a new fact, visual reveal, question, contrast, or payoff. No repeated explanation.
- Use pattern interrupts: contrast, reveal, quick question, unexpected comparison, or concise on-screen phrase every 1–2 seconds.
- Visual direction must be concrete and cinematic: specify changing shot size, camera push/pull, foreground/background movement, product or business detail, and a visual transition into the next beat. Avoid generic static presenter shots.
- Use concise on-screen caption phrases (2–5 words), not full paragraphs. Use bold visual metaphors and motion-graphic ideas that match the narration.
- Target exactly 7 sequential scenes for a 30–45 second Short, each with one clear beat and a fast transition to the next.
- Never invent statistics, revenue, dates, founder quotes, or causal claims. If a figure is uncertain or illustrative, label it as an example rather than a fact. Do not promise returns or present personalized financial advice.
- Must provide 7 sequential scenes featuring Alex with explicit animated character poses ('hook_shocked', 'problem_concerned', 'explaining_insight', 'chart_pointing', 'celebrating_growth', 'thinking_rule', 'cta_thumbsup').`;

    const prompt = `Create a viral 9:16 short video storyboard package on: "${safeTopic}".
Starring Character: "${characterName}".
Category: ${category || 'Money & Business'}.
Tone: ${tone || 'High Energy & Actionable Storytelling'}.
Target Duration: ${targetDurationSec} seconds (between 30 and 45 seconds).

Narration quality requirements:
- Keep spoken narration within a natural short-form pace; do not cram paragraphs into scenes.
- Make the first line specific and curiosity-driven, not a generic greeting.
- Use concrete explanations and transitions so each scene naturally leads into the next.
- Use only defensible facts. Never fabricate precise metrics, dates, quotations, or financial outcomes; label hypothetical calculations clearly.
- End with one useful action or question and a brief platform-appropriate CTA.
${!isIndia ? `- YOUTUBE USA HYBRID PACING: use exactly 7 scenes, 2–5-word caption phrases, short punchy voiceover lines, and a new visual beat or pattern interrupt every 1–2 seconds. Aim for roughly 2.8–3.4 spoken words per second. Use a hook → twist → problem → mechanism → proof/example → actionable takeaway → CTA arc. Each visualDescription must describe specific camera movement, changing shot composition, and a transition—not just a static character pose.` : `- INSTAGRAM INDIA pacing and Hinglish style remain unchanged.`}

Structure the response with:
1. title: Click-worthy, curiosity-inducing title with appropriate emojis.
2. hook: Powerful opening hook (0-5s) that stops scrolling instantly.
3. characterName: "${characterName}"
4. scenes: Array of ${isIndia ? '5 to 7' : 'exactly 7'} sequential storyboard scenes totaling exactly ${targetDurationSec} seconds:
   - Scene 1: The Hook / Disruption (characterPose: 'hook_shocked')
   - Scene 2: The Hidden Trap / Problem (characterPose: 'problem_concerned')
   - Scene 3: The Secret Mechanism / Insight (characterPose: 'explaining_insight')
   - Scene 4: The Real Numbers / Data Proof (characterPose: 'chart_pointing')
   - Scene 5: The Compounding Flywheel / Scale (characterPose: 'celebrating_growth')
   - Scene 6: The Actionable Rule or Formula (characterPose: 'thinking_rule')
   - Scene 7: The Takeaway & Call to Action (characterPose: 'cta_thumbsup')
   
   Each scene must include:
   - sceneNumber (1, 2, 3...)
   - startSec (number)
   - endSec (number)
   - characterPose ('hook_shocked' | 'problem_concerned' | 'explaining_insight' | 'chart_pointing' | 'celebrating_growth' | 'thinking_rule' | 'cta_thumbsup')
   - characterEmotion (short emotion tag)
   - visualDescription (detailed description of character gesture, setting, background elements, floating charts/coins)
   - narration (the spoken script text in ${isIndia ? 'authentic Hinglish' : 'American English'})
   - captionHighlight (2-4 key impact words to highlight in yellow/green)
   - metricCallout (specific currency figure like "${isIndia ? '₹8,000 Crore' : '$1.50 Hot Dog'}")
5. description: Platform-tailored description (${isIndia ? 'Instagram caption with engagement question & CTA' : 'YouTube Shorts description with pinned comment teaser'}).
6. hashtags: Array of 6 to 10 viral, targeted hashtags.
7. keyTakeaway: One-sentence actionable summary.
8. estimatedDurationSec: Number (${targetDurationSec}).
9. channel: "${channelId}"`;

    let scriptTimeout: ReturnType<typeof setTimeout> | undefined;
    const response = await Promise.race([
  callGeminiWithModelFallback(
        (modelName) =>
          ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction,
              temperature: 0.7,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  hook: { type: Type.STRING },
                  channel: { type: Type.STRING },
                  characterName: { type: Type.STRING },
                  estimatedDurationSec: { type: Type.NUMBER },
                  keyTakeaway: { type: Type.STRING },
                  description: { type: Type.STRING },
                  hashtags: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  scenes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        sceneNumber: { type: Type.NUMBER },
                        startSec: { type: Type.NUMBER },
                        endSec: { type: Type.NUMBER },
                        characterPose: { type: Type.STRING },
                        characterEmotion: { type: Type.STRING },
                        metricCallout: { type: Type.STRING },
                        visualDescription: { type: Type.STRING },
                        narration: { type: Type.STRING },
                        captionHighlight: { type: Type.STRING },
                      },
                      required: [
                        'sceneNumber',
                        'startSec',
                        'endSec',
                        'characterPose',
                        'visualDescription',
                        'narration',
                        'captionHighlight',
                      ],
                    },
                  },
                },
                required: [
                  'title',
                  'hook',
                  'scenes',
                  'description',
                  'hashtags',
                  'keyTakeaway',
                  'estimatedDurationSec',
                ],
              },
            },
          }),
        ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'],
        { label: 'Generate Script Content', maxRetries: 1, baseDelayMs: 1000, maxDelayMs: 4000 }
      ),
      new Promise<never>((_, reject) => {
        scriptTimeout = setTimeout(() => {
          const timeoutError: any = new Error('Script generation timed out after 65 seconds. Please retry; your topic and settings are preserved.');
          timeoutError.status = 503;
          reject(timeoutError);
        }, 65000);
      }),
    ]).finally(() => {
      if (scriptTimeout) clearTimeout(scriptTimeout);
    });

    const parsed = parseGeminiJson(response.text, 'Script generator');
    validateGeneratedVideo(parsed, channelId, targetDurationSec);
    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Error generating video content:', error);
    const errInfo = formatGeminiErrorResponse(error);
    if (errInfo.isTemporary) {
      const fallback = buildLocalFallbackVideo(
        req.body.topic.trim(),
        req.body.channelId,
        Number.isInteger(req.body.targetDurationSec) ? req.body.targetDurationSec : 35
      );
      validateGeneratedVideo(fallback, req.body.channelId, fallback.estimatedDurationSec);
      return res.json({
        success: true,
        data: fallback,
        notice: 'The AI service is temporarily unavailable. A backup draft was created; verify topic-specific facts before publishing.'
      });
    }
    return res.status(errInfo.status).json({
      success: false,
      error: errInfo.friendlyMessage,
      isTemporary: errInfo.isTemporary,
      originalMessage: errInfo.originalMessage,
    });
  }
});

// 2. Generate 5 Proven Hook Formulas (Hook Lab)
app.post('/api/generate-hooks', async (req, res) => {
  try {
    const { channelId, topic, contextScript } = req.body || {};
    if (!['instagram-india', 'youtube-usa'].includes(channelId)) {
      return res.status(400).json({ error: 'A supported channelId is required.' });
    }
    if (typeof topic !== 'string' || topic.trim().length === 0 || topic.length > 300) {
      return res.status(400).json({ error: 'Topic is required and must be 300 characters or fewer.' });
    }
    if (contextScript !== undefined && (typeof contextScript !== 'string' || contextScript.length > 3000)) {
      return res.status(400).json({ error: 'Context script must be 3,000 characters or fewer.' });
    }
    const safeTopic = topic.trim();
    const isIndia = channelId === 'instagram-india';

    const systemInstruction = `You are a viral retention specialist for short form video (Instagram Reels and YouTube Shorts).
Your job is to generate 5 distinct opening hooks using 5 battle-tested psychological formulas:
1. "Negative / Threat" (e.g. Stop doing this, Avoid this costly mistake)
2. "Curiosity Gap" (e.g. The secret truth nobody talks about...)
3. "Contrarian / Hot Take" (e.g. Why conventional wisdom is keeping you broke...)
4. "Data / Number Shock" (e.g. How this 21yo made ₹X / $Y in 90 days...)
5. "Story / Behind-The-Scenes Loop" (e.g. In 2010, this founder was rejected by 40 investors...)

Rules:
${
  isIndia
    ? '- Natural Hinglish tone, Indian Rupee (₹) context, relatable Indian millennial/Gen Z angles.'
    : '- Natural American English tone, US Dollar ($) context, punchy American business/hustle culture angles.'
}
- Each hook must take 3 to 5 seconds to speak (under 18 words).
- Provide predicted retention rating (1 to 100) and rationale.`;

    const prompt = `Topic: "${safeTopic}".
${contextScript ? `Context Script: "${contextScript.slice(0, 300)}..."` : ''}

Generate 5 hook options conforming to the 5 formulas.`;

    const response = await callGeminiWithModelFallback(
      (modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.8,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                hooks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      formulaName: { type: Type.STRING },
                      formulaType: {
                        type: Type.STRING,
                        description:
                          'negative_threat | curiosity_gap | contrarian | data_shock | story_loop',
                      },
                      hookText: { type: Type.STRING },
                      retentionScore: { type: Type.NUMBER },
                      whyItWorks: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'formulaName',
                      'formulaType',
                      'hookText',
                      'retentionScore',
                      'whyItWorks',
                    ],
                  },
                },
              },
              required: ['hooks'],
            },
          },
        }),
      ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'],
      { label: 'Generate Hooks' }
    );

    const parsed = parseGeminiJson(response.text, 'Hook Lab');
    return res.json({ success: true, hooks: validateGeneratedHooks(parsed) });
  } catch (error: any) {
    console.error('Error generating hooks:', error);
    const errInfo = formatGeminiErrorResponse(error);
    return res.status(errInfo.status).json({
      success: false,
      error: errInfo.friendlyMessage,
      isTemporary: errInfo.isTemporary,
      originalMessage: errInfo.originalMessage,
    });
  }
});

// 3. Generate Daily Video Ideas
app.post('/api/generate-ideas', async (req, res) => {
  // Keep request values available to the catch handler so local fallback ideas
  // can still be returned when Gemini is temporarily unavailable.
  const channelId = req.body?.channelId;
  const count = req.body?.count ?? 6;
  try {
    const { niche } = req.body || {};
    if (!['instagram-india', 'youtube-usa'].includes(channelId)) {
      return res.status(400).json({ error: 'A supported channelId is required.' });
    }
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return res.status(400).json({ error: 'Idea count must be a whole number between 1 and 10.' });
    }
    if (niche !== undefined && (typeof niche !== 'string' || niche.length > 160)) {
      return res.status(400).json({ error: 'Niche must be 160 characters or fewer.' });
    }
    const safeNiche = typeof niche === 'string' && niche.trim() ? niche.trim() : 'Trending Money & Business Stories';
    const isIndia = channelId === 'instagram-india';

    const systemInstruction = isIndia
      ? `You are an idea strategist for Instagram India money/business reels.
Create ${count} trending, original video concepts tailored for Indian viewers.
Focus on: Personal finance hacks (₹), Indian startups (Zerodha, Zomato, Tata, Reliance, Swiggy), side hustles in India, Indian tax saving, SIP compounding, Indian real estate truth, Kirana tech.
Tone: Hinglish concepts, relatable to Indian Gen Z & salaried professionals.`
      : `You are an idea strategist for YouTube Shorts USA money/business channel.
Create ${count} trending, high-retention video concepts tailored for American viewers.
Focus on: Company secrets & unit economics (Costco, Apple, Nvidia, Amazon, Nike), American side hustles, Roth IRA compounding ($), wealth habits, startup breakdowns, inflation survival hacks.
Tone: Punchy American business storytelling.`;

    const prompt = `Generate ${count} original daily video ideas for ${channelId}.
Category/Niche focus: ${safeNiche}.

Each idea must have:
- title: catchy headline
- angle: the surprising angle or insight
- targetAudience: who this targets
- hookSample: 1 quick opening hook line
- estimatedViewsTier: 'Viral (1M+)' | 'High Reach (500K)' | 'Steady Compounder (100K)'
- category: e.g., 'Unit Economics', 'Money Hack', 'Founder Story', 'Mistake to Avoid'`;

    let ideaTimeout: ReturnType<typeof setTimeout> | undefined;
    const response = await Promise.race([
      callGeminiWithModelFallback(
        (modelName) =>
          ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.8,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                ideas: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      category: { type: Type.STRING },
                      angle: { type: Type.STRING },
                      targetAudience: { type: Type.STRING },
                      hookSample: { type: Type.STRING },
                      estimatedViewsTier: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'title',
                      'category',
                      'angle',
                      'targetAudience',
                      'hookSample',
                      'estimatedViewsTier',
                    ],
                  },
                },
              },
              required: ['ideas'],
            },
          },
        }),
        ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'],
        { label: 'Generate Daily Ideas', maxRetries: 0 }
      ),
      new Promise<never>((_, reject) => {
        ideaTimeout = setTimeout(() => {
          const timeoutError: any = new Error('Automatic topic generation timed out after 22 seconds.');
          timeoutError.status = 503;
          reject(timeoutError);
        }, 22000);
      }),
    ]).finally(() => {
      if (ideaTimeout) clearTimeout(ideaTimeout);
    });

    const parsed = parseGeminiJson(response.text, 'Idea generator');
    return res.json({ success: true, ideas: validateGeneratedIdeas(parsed, count) });
  } catch (error: any) {
    console.error('Error generating ideas:', error);

    // Keep automatic topic selection working when every Gemini model is temporarily busy.
    // These channel-specific fallback ideas are returned only for transient upstream failures.
    if (isRetryableGeminiError(error)) {
      const fallbackIdeas = channelId === 'instagram-india'
        ? [
            { title: 'Why India’s UPI QR Code Changed Small Businesses Forever', category: 'Indian Business', angle: 'How tiny merchants adopted digital payments at scale', targetAudience: 'Indian students, salaried viewers and small-business owners', hookSample: 'Aaj India ke chhote dukaan wale bhi digital payment se business badha rahe hain—kaise?', estimatedViewsTier: 'High Reach (500K)' },
            { title: 'The Hidden Business Model Behind India’s 10-Minute Delivery Race', category: 'Startup & Founder Stories', angle: 'Convenience, delivery costs and unit economics', targetAudience: 'Indian startup and business-curious viewers', hookSample: '10 minute mein delivery dene wali companies actually paisa kaise banati hain?', estimatedViewsTier: 'Viral (1M+)' },
            { title: 'SIP vs Keeping Cash: What Compounding Can Change Over 10 Years', category: 'Money & Wealth Hacks', angle: 'Explain compounding with a simple rupee example, without promising returns', targetAudience: 'Indian first-time investors and young earners', hookSample: 'Agar aap har mahine thoda invest karo, toh time ka power kitna bada ho sakta hai?', estimatedViewsTier: 'High Reach (500K)' },
            { title: 'How a Small Indian D2C Brand Builds Trust Without Huge Ads', category: 'Startup & Founder Stories', angle: 'Community, repeat customers and smart distribution', targetAudience: 'Indian founders and aspiring entrepreneurs', hookSample: 'Bina crore ke ads chalaye ek chhota brand customers ka trust kaise jeetta hai?', estimatedViewsTier: 'Steady Compounder (100K)' },
            { title: 'Why Your Salary Disappears Before Month-End: The 3-Bucket Budget', category: 'Money & Wealth Hacks', angle: 'A practical needs, savings and wants budgeting framework', targetAudience: 'Indian salaried professionals and young adults', hookSample: 'Salary aate hi khatam ho jaati hai? Ye simple 3-bucket rule try karo.', estimatedViewsTier: 'High Reach (500K)' },
            { title: 'What Makes Zerodha Different From Traditional Brokers?', category: 'Company Unit Economics', angle: 'Low-cost brokerage, technology and customer-led growth', targetAudience: 'Indian finance and startup viewers', hookSample: 'Zerodha ne brokerage industry ka pura game kaise badal diya?', estimatedViewsTier: 'Viral (1M+)' },
          ]
        : [
            { title: 'The $1.50 Costco Hot Dog: A Masterclass in Loss-Leader Pricing', category: 'Company Unit Economics', angle: 'How a low-price item can strengthen customer loyalty and store traffic', targetAudience: 'US business, retail and personal-finance viewers', hookSample: 'Why has Costco refused to raise its hot dog price for decades?', estimatedViewsTier: 'Viral (1M+)' },
            { title: 'How Dollar Stores Make Money on Tiny Margins', category: 'Company Unit Economics', angle: 'Product mix, inventory turns and neighborhood convenience', targetAudience: 'American business-curious viewers', hookSample: 'How does a store make money selling so many things for just a few dollars?', estimatedViewsTier: 'High Reach (500K)' },
            { title: 'Roth IRA vs Regular Savings: Understanding Long-Term Compounding', category: 'Money & Wealth Hacks', angle: 'Explain tax treatment and compounding without guaranteeing returns', targetAudience: 'US young professionals and beginner investors', hookSample: 'What makes a Roth IRA different from simply leaving money in a bank account?', estimatedViewsTier: 'High Reach (500K)' },
            { title: 'Why Trader Joe’s Keeps Its Stores Small', category: 'Company Unit Economics', angle: 'Private labels, focused assortment and customer experience', targetAudience: 'US retail and entrepreneurship viewers', hookSample: 'Why does Trader Joe’s avoid looking like a giant supermarket?', estimatedViewsTier: 'High Reach (500K)' },
            { title: 'The Subscription Trap: How Free Trials Turn Into Recurring Revenue', category: 'Business Model Breakdown', angle: 'Recurring billing, retention and consumer awareness', targetAudience: 'American consumers and business viewers', hookSample: 'That free trial may be worth more to the company than you think.', estimatedViewsTier: 'Steady Compounder (100K)' },
            { title: 'How Costco’s Membership Model Creates Predictable Revenue', category: 'Company Unit Economics', angle: 'Membership fees, renewal behavior and retail economics', targetAudience: 'US startup and business-curious viewers', hookSample: 'What if a retailer made money before you even bought anything?', estimatedViewsTier: 'Viral (1M+)' },
          ];

      const ideas = fallbackIdeas.slice(0, count).map((idea, index) => ({
        id: `fallback-${channelId}-${Date.now()}-${index + 1}`,
        ...idea,
      }));
      console.warn(`[Generate Daily Ideas] Gemini unavailable; returned ${ideas.length} curated fallback ideas for automatic topic selection.`);
      return res.json({ success: true, ideas, fallback: true });
    }

    const errInfo = formatGeminiErrorResponse(error);
    return res.status(errInfo.status).json({
      success: false,
      error: errInfo.friendlyMessage,
      isTemporary: errInfo.isTemporary,
      originalMessage: errInfo.originalMessage,
    });
  }
});

// 4. Server-Side TTS Generation using Gemini Flash TTS
app.post('/api/generate-tts', async (req, res) => {
  try {
    const { text, channelId, voicePreference } = req.body || {};
    if (typeof text !== 'string' || text.trim().length === 0 || text.length > 1000) {
      return res.status(400).json({ error: 'Text is required and must be 1,000 characters or fewer for TTS.' });
    }
    if (!['instagram-india', 'youtube-usa'].includes(channelId)) {
      return res.status(400).json({ error: 'A supported channelId is required for TTS.' });
    }

    const isIndia = channelId === 'instagram-india';
    const allowedVoices = ['Kore', 'Puck', 'Zephyr', 'Aoede', 'Fenrir'];
    if (voicePreference !== undefined && !allowedVoices.includes(voicePreference)) {
      return res.status(400).json({ error: 'Unsupported TTS voice preference.' });
    }
    const voiceName = voicePreference || (isIndia ? 'Kore' : 'Zephyr');

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim(),
              speechMetadata: {
                style: isIndia
                  ? 'Energetic, natural Indian podcast and social media creator'
                  : 'Fast-paced, confident American social media storyteller',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const audioPart = response.candidates?.[0]?.content?.parts?.find(
      (part: any) => typeof part.inlineData?.data === 'string' && part.inlineData.data.length > 0
    );
    if (!audioPart?.inlineData?.data) {
      return res.status(502).json({ error: 'TTS model did not return audio data. Please retry.' });
    }

    const mimeType = typeof audioPart.inlineData.mimeType === 'string'
      ? audioPart.inlineData.mimeType.toLowerCase()
      : '';
    let audioBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
    let outputMimeType = mimeType;

    // Gemini commonly returns raw 16-bit little-endian PCM. Wrap it in a WAV
    // container so browsers can play the generated audio as a normal audio URL.
    if (mimeType.startsWith('audio/l16') || mimeType.startsWith('audio/pcm')) {
      const rateMatch = mimeType.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 96000 || audioBuffer.length === 0) {
        return res.status(502).json({ error: 'TTS model returned audio with unsupported PCM metadata. Please retry.' });
      }
      const wavHeader = Buffer.alloc(44);
      wavHeader.write('RIFF', 0);
      wavHeader.writeUInt32LE(36 + audioBuffer.length, 4);
      wavHeader.write('WAVE', 8);
      wavHeader.write('fmt ', 12);
      wavHeader.writeUInt32LE(16, 16);
      wavHeader.writeUInt16LE(1, 20);
      wavHeader.writeUInt16LE(1, 22);
      wavHeader.writeUInt32LE(sampleRate, 24);
      wavHeader.writeUInt32LE(sampleRate * 2, 28);
      wavHeader.writeUInt16LE(2, 32);
      wavHeader.writeUInt16LE(16, 34);
      wavHeader.write('data', 36);
      wavHeader.writeUInt32LE(audioBuffer.length, 40);
      audioBuffer = Buffer.concat([wavHeader, audioBuffer]);
      outputMimeType = 'audio/wav';
    } else if (mimeType !== 'audio/wav' && mimeType !== 'audio/x-wav') {
      return res.status(502).json({ error: 'TTS model returned an unsupported audio format. Please retry.' });
    }

    return res.json({
      success: true,
      audioUrl: `data:${outputMimeType};base64,${audioBuffer.toString('base64')}`,
    });
  } catch (error: any) {
    console.warn('Server TTS not available or error, returning fallback info:', error.message);
    return res.status(200).json({
      success: false,
      fallbackToBrowserTTS: true,
      message: error.message || 'Web Speech API fallback enabled.',
    });
  }
});

// 4b. Generate Full MP4 Video with Gemini AI Voiceover, 9:16 Visuals & Subtitles
app.post('/api/generate-mp4-video', async (req, res) => {
  try {
    const { video, voicePreference, bgmStyle, bgmVolume } = req.body || {};
    if (!video || typeof video !== 'object' || Array.isArray(video) || !Array.isArray(video.scenes)) {
      return res.status(400).json({ error: 'A video object with a scenes array is required for MP4 rendering.' });
    }
    if (!['instagram-india', 'youtube-usa'].includes(video.channelId)) {
      return res.status(400).json({ error: 'Unsupported video channel.' });
    }
    if (video.scenes.length < 1 || video.scenes.length > 10) {
      return res.status(400).json({ error: 'MP4 rendering supports between 1 and 10 scenes.' });
    }
    if (typeof video.title !== 'string' || video.title.length > 120) {
      return res.status(400).json({ error: 'Video title must be a string of 120 characters or fewer.' });
    }

    let previousEnd = 0;
    let maxSceneEnd = 0;
    for (const [index, scene] of video.scenes.entries()) {
      if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
        return res.status(400).json({ error: `Scene ${index + 1} is invalid.` });
      }
      const { startSec, endSec, narration, visualDescription, captionHighlight } = scene;
      if (
        !Number.isFinite(startSec) ||
        !Number.isFinite(endSec) ||
        startSec < 0 ||
        endSec <= startSec ||
        endSec > 90 ||
        startSec < previousEnd
      ) {
        return res.status(400).json({ error: `Scene ${index + 1} has invalid or out-of-order timing.` });
      }
      if (
        typeof narration !== 'string' || narration.trim().length === 0 || narration.length > 1200 ||
        typeof visualDescription !== 'string' || visualDescription.length > 800 ||
        typeof captionHighlight !== 'string' || captionHighlight.length > 100
      ) {
        return res.status(400).json({ error: `Scene ${index + 1} contains missing or oversized text.` });
      }
      previousEnd = endSec;
      maxSceneEnd = Math.max(maxSceneEnd, endSec);
    }

    const safeVideo = {
      ...video,
      title: video.title.trim(),
      estimatedDurationSec: maxSceneEnd,
    };
    const allowedVoices = ['Kore', 'Puck', 'Zephyr', 'Aoede', 'Fenrir'];
    const safeVoicePreference = allowedVoices.includes(voicePreference) ? voicePreference : undefined;
    const safeBgmStyle = ['lofi-groove', 'trap-hustle', 'deep-tech', 'none'].includes(bgmStyle) ? bgmStyle : 'none';
    const safeBgmVolume = Number.isFinite(bgmVolume) ? Math.min(0.5, Math.max(0, bgmVolume)) : 0.2;

    const renderResult = await generateMp4Video(safeVideo, {
      voicePreference: safeVoicePreference,
      bgmStyle: safeBgmStyle,
      bgmVolume: safeBgmVolume,
      aiInstance: ai,
      exportsDir: EXPORTS_DIR,
    });

    // Update video record in persistent store if found
    const existing = store.videos.find((v) => v.id === video.id);
    if (existing) {
      existing.mp4Url = renderResult.mp4Url;
      existing.mp4GeneratedAt = new Date().toISOString();
      existing.mp4FileSize = renderResult.fileSizeMb;
      saveData(store);
    }

    return res.json(renderResult);
  } catch (error: any) {
    console.error('Error generating MP4 video:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate MP4 video with FFmpeg & Gemini AI.',
    });
  }
});

// 4c. Transcode Client-Recorded WebM to Universal MP4
app.post('/api/convert-to-mp4', async (req, res) => {
  try {
    const { videoBase64, title } = req.body || {};
    if (typeof videoBase64 !== 'string' || videoBase64.length === 0) {
      return res.status(400).json({ error: 'Base64 WebM video data is required.' });
    }

    let encodedVideo = videoBase64;
    if (videoBase64.startsWith('data:')) {
      // Use the final ;base64, delimiter so MediaRecorder codec labels containing
      // commas (for example, video/webm;codecs=vp9,opus) remain supported.
      const markerIndex = videoBase64.toLowerCase().lastIndexOf(';base64,');
      const metadata = markerIndex >= 0 ? videoBase64.slice(0, markerIndex + 7) : '';
      if (!/^data:video\/webm(?:;[^]*)?;base64$/i.test(metadata)) {
        return res.status(400).json({ error: 'Only Base64-encoded WebM recordings are supported.' });
      }
      encodedVideo = videoBase64.slice(markerIndex + 8);
    }
    if (
      encodedVideo.length > 40 * 1024 * 1024 ||
      encodedVideo.length % 4 !== 0 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encodedVideo)
    ) {
      return res.status(400).json({ error: 'Video data is malformed or exceeds the 30 MB upload limit.' });
    }

    const buffer = Buffer.from(encodedVideo, 'base64');
    if (buffer.length < 4 || buffer.length > 30 * 1024 * 1024 || buffer.toString('hex', 0, 4) !== '1a45dfa3') {
      return res.status(400).json({ error: 'The uploaded file is not a valid WebM recording or exceeds 30 MB.' });
    }
    if (title !== undefined && (typeof title !== 'string' || title.length > 120)) {
      return res.status(400).json({ error: 'Video title must be a string of 120 characters or fewer.' });
    }

    const result = await convertWebmToMp4(buffer, EXPORTS_DIR, title);

    return res.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error('Error converting video to MP4:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to transcode video to MP4.',
    });
  }
});

// 5. Video CRUD / Storage
app.get('/api/videos', (req, res) => {
  res.json({ success: true, videos: store.videos });
});

app.post('/api/videos', (req, res) => {
  const newVideo = req.body;
  if (!newVideo || typeof newVideo !== 'object' || Array.isArray(newVideo)) {
    return res.status(400).json({ success: false, error: 'A valid video object is required.' });
  }
  if (
    typeof newVideo.title !== 'string' ||
    newVideo.title.trim().length === 0 ||
    newVideo.title.length > 200 ||
    !['instagram-india', 'youtube-usa'].includes(newVideo.channelId) ||
    (newVideo.id !== undefined && (typeof newVideo.id !== 'string' || newVideo.id.length > 120))
  ) {
    return res.status(400).json({ success: false, error: 'Video title, channel, or ID is invalid.' });
  }

  const now = new Date().toISOString();
  newVideo.id = newVideo.id || `vid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  newVideo.updatedAt = now;
  if (!newVideo.createdAt) newVideo.createdAt = now;

  const existingIdx = store.videos.findIndex((v) => v.id === newVideo.id);
  const previousVideo = existingIdx >= 0 ? store.videos[existingIdx] : null;
  if (existingIdx >= 0) store.videos[existingIdx] = newVideo;
  else store.videos.unshift(newVideo);

  if (!saveData(store)) {
    if (existingIdx >= 0) store.videos[existingIdx] = previousVideo;
    else store.videos.shift();
    return res.status(500).json({ success: false, error: 'Could not save video. Please retry.' });
  }
  return res.json({ success: true, video: newVideo });
});

app.delete('/api/videos/:id', (req, res) => {
  const { id } = req.params;
  const previousVideos = store.videos;
  const previousSchedules = store.schedules;
  store.videos = store.videos.filter((v) => v.id !== id);
  store.schedules = store.schedules.filter((s) => s.videoId !== id);
  if (!saveData(store)) {
    store.videos = previousVideos;
    store.schedules = previousSchedules;
    return res.status(500).json({ success: false, error: 'Could not delete video. Please retry.' });
  }
  return res.json({ success: true, message: 'Deleted' });
});

// 6. Schedule CRUD
app.get('/api/schedules', (req, res) => {
  res.json({ success: true, schedules: store.schedules });
});

app.post('/api/schedules', (req, res) => {
  const newSchedule = req.body;
  if (!newSchedule || typeof newSchedule !== 'object' || Array.isArray(newSchedule)) {
    return res.status(400).json({ success: false, error: 'A valid schedule object is required.' });
  }
  const validDate = typeof newSchedule.scheduledDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(newSchedule.scheduledDate);
  const validTime = typeof newSchedule.scheduledTime === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(newSchedule.scheduledTime);
  if (
    typeof newSchedule.videoId !== 'string' || newSchedule.videoId.length === 0 || newSchedule.videoId.length > 120 ||
    typeof newSchedule.videoTitle !== 'string' || newSchedule.videoTitle.trim().length === 0 || newSchedule.videoTitle.length > 200 ||
    !['instagram-india', 'youtube-usa'].includes(newSchedule.channelId) ||
    !validDate || !validTime ||
    typeof newSchedule.timezone !== 'string' || newSchedule.timezone.length > 80 ||
    !['pending', 'ready_for_upload', 'published'].includes(newSchedule.status) ||
    (newSchedule.id !== undefined && (typeof newSchedule.id !== 'string' || newSchedule.id.length > 120))
  ) {
    return res.status(400).json({ success: false, error: 'Schedule details are invalid. Check video, channel, date, time, timezone, and status.' });
  }

  newSchedule.id = newSchedule.id || `sch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  newSchedule.updatedAt = new Date().toISOString();
  const existingIdx = store.schedules.findIndex((s) => s.id === newSchedule.id);
  const previousSchedule = existingIdx >= 0 ? store.schedules[existingIdx] : null;
  if (existingIdx >= 0) store.schedules[existingIdx] = newSchedule;
  else store.schedules.push(newSchedule);

  if (!saveData(store)) {
    if (existingIdx >= 0) store.schedules[existingIdx] = previousSchedule;
    else store.schedules.pop();
    return res.status(500).json({ success: false, error: 'Could not save schedule. Please retry.' });
  }
  return res.json({ success: true, schedule: newSchedule });
});

app.delete('/api/schedules/:id', (req, res) => {
  const { id } = req.params;
  const previousSchedules = store.schedules;
  store.schedules = store.schedules.filter((s) => s.id !== id);
  if (!saveData(store)) {
    store.schedules = previousSchedules;
    return res.status(500).json({ success: false, error: 'Could not remove schedule. Please retry.' });
  }
  return res.json({ success: true, message: 'Schedule removed' });
});

// 7. Verify Live Platform URL (Strict verification: Rule #8)
// "Never claim a video was published unless the platform confirms success"
app.post('/api/verify-publish-url', (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ success: false, error: 'A valid request body is required.' });
  }

  const { platform, liveUrl, videoId } = body;
  if (typeof liveUrl !== 'string' || liveUrl.trim().length === 0 || liveUrl.length > 2048) {
    return res.status(400).json({ success: false, error: 'Live URL must be a non-empty string of 2048 characters or fewer.' });
  }
  if (videoId !== undefined && (typeof videoId !== 'string' || videoId.length > 120)) {
    return res.status(400).json({ success: false, error: 'Video ID is invalid.' });
  }

  const cleanUrl = liveUrl.trim();
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(cleanUrl);
  } catch {
    return res.status(400).json({ success: false, error: 'Please enter a valid HTTPS platform URL.' });
  }

  if (parsedUrl.protocol !== 'https:') {
    return res.status(400).json({ success: false, error: 'Only HTTPS publication URLs are accepted.' });
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  const isInstagramHost = hostname === 'instagram.com' || hostname === 'www.instagram.com';
  const isYouTubeHost = hostname === 'youtube.com' || hostname === 'www.youtube.com' || hostname === 'm.youtube.com' || hostname === 'youtu.be';
  const requestedPlatform = platform === 'instagram' || platform === 'youtube' ? platform : '';

  if (!requestedPlatform || (requestedPlatform === 'instagram' && !isInstagramHost) || (requestedPlatform === 'youtube' && !isYouTubeHost)) {
    return res.status(400).json({ success: false, error: 'The URL host does not match the selected publishing platform.' });
  }

  let postId = '';
  if (requestedPlatform === 'instagram') {
    const match = parsedUrl.pathname.match(/^\/(?:reel|p)\/([A-Za-z0-9_-]+)\/?$/);
    postId = match?.[1] || '';
  } else if (hostname === 'youtu.be') {
    const match = parsedUrl.pathname.match(/^\/([A-Za-z0-9_-]+)\/?$/);
    postId = match?.[1] || '';
  } else {
    const match = parsedUrl.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)\/?$/);
    postId = match?.[1] || '';
  }

  if (!postId) {
    return res.status(400).json({
      success: false,
      error: 'Unsupported link format. Use an Instagram Reel/post URL or a YouTube Shorts URL.',
    });
  }

  // This endpoint validates URL structure only. It does not query the platform,
  // so it must never mark a post as published or claim that the post is live.
  if (videoId) {
    const video = store.videos.find((v) => v.id === videoId);
    if (video) {
      video.liveUrl = cleanUrl;
      video.platformPostId = postId;
      saveData(store);
    }
  }

  return res.json({
    success: true,
    verified: false,
    platform: requestedPlatform,
    postId,
    liveUrl: cleanUrl,
    message: 'Link format validated. VidPulse cannot confirm that the post exists or is publicly live; publication status has not been changed.',
  });
});

// 8. Platform API Diagnostics & Capability Check
app.get('/api/platform-status', (req, res) => {
  // Transparent disclosure of platform integration status:
  // Shows clearly which features work free & locally vs which require external Meta/YouTube OAuth keys
  res.json({
    localFeatures: {
      aiGeneration: 'ACTIVE (Gemini 3.8 Flash)',
      hookEngine: 'ACTIVE (5 Viral Retention Formulas)',
      verticalStudio: 'ACTIVE (9:16 Canvas & Subtitle Engine)',
      audioNarration: 'ACTIVE (Gemini Flash TTS + Web Speech API)',
      audioSoundtrack: 'ACTIVE (Web Audio API Synthesizer)',
      videoExporter: 'ACTIVE (In-browser MediaRecorder Canvas to WebM)',
      schedulingEngine: 'ACTIVE (Local IST & EST Calendar Queue)',
    },
    externalIntegrations: {
      metaInstagramGraphApi: {
        connected: false,
        requiresOAuth: true,
        requirements: [
          'Meta for Developers App ID',
          'Facebook Page linked to Instagram Business Account',
          'pages_show_list, instagram_basic, instagram_content_publish permissions',
          'Server-to-server video container upload URL',
        ],
        directManualPublishWorkflowAvailable: true,
      },
      youtubeDataApiV3: {
        connected: Boolean(readYoutubeTokens()?.refresh_token),
        configured: youtubeOAuthConfigured(),
        requiresOAuth: true,
        requirements: [
          'Google Cloud Project with YouTube Data API v3 enabled',
          'OAuth 2.0 Client ID with https://www.googleapis.com/auth/youtube.upload scope',
          'User Consent flow',
        ],
        directManualPublishWorkflowAvailable: true,
      },
    },
    publicationPolicy:
      'Strict Zero-Simulation Policy: Videos are only marked as Published after an authentic platform API confirms the upload. URL format validation alone never confirms publication.',
  });
});

// -------------------------------------------------------------
// Ensure unhandled /api/* routes return JSON 404 instead of Vite index.html
// -------------------------------------------------------------
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: `API route ${req.method} ${req.path} not found.`,
    isTemporary: false,
  });
});

// Explicit error handler for /api to guarantee JSON output
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api')) {
    console.error('[API Error Caught]', err);
    const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
    return res.status(status).json({
      success: false,
      error: status === 413 ? 'Request payload is too large.' : status === 400 ? 'Invalid request.' : status === 500 ? 'An unexpected internal server error occurred.' : 'Request could not be processed.',
      isTemporary: status === 500 || status === 503,
    });
  }
  next(err);
});

// -------------------------------------------------------------
// Vite middleware in dev or static files in production
// -------------------------------------------------------------
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      port: PORT,
      host: '0.0.0.0',
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 VidPulse Studio running on http://0.0.0.0:${PORT}`);
});
