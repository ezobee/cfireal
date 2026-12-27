import crypto from 'node:crypto';

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
}

function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || '';
  const publicBaseUrl = (process.env.R2_PUBLIC_BASE_URL?.trim() || '').replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicBaseUrl) {
    return null;
  }

  // Reject obvious placeholder values so we never try uploading to fake credentials
  if (
    accountId.startsWith('your_') ||
    accessKeyId.startsWith('your_') ||
    secretAccessKey.startsWith('your_') ||
    publicBaseUrl.includes('pub-xxxxxxxx')
  ) {
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName, publicBaseUrl };
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmac(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function encodeRfc3986(segment: string): string {
  return encodeURIComponent(segment).replace(/[!'()*]/g, (c) =>
    `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function getAmzDate(now = new Date()): { amzDate: string; dateStamp: string } {
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function sanitizeSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function buildR2Key(folder: string, filename: string, contentType: string): string {
  const safeFolder = sanitizeSegment(folder || 'uploads', 'uploads');
  const extFromMime =
    contentType === 'image/webp'
      ? 'webp'
      : contentType === 'image/png'
        ? 'png'
        : contentType === 'image/jpeg' || contentType === 'image/jpg'
          ? 'jpg'
          : contentType === 'image/gif'
            ? 'gif'
            : contentType === 'video/mp4'
              ? 'mp4'
              : contentType === 'video/webm'
                ? 'webm'
                : 'bin';

  const base = sanitizeSegment(filename.replace(/\.[^.]+$/, ''), 'asset');
  const stamp = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  return `${safeFolder}/${stamp}-${base}.${extFromMime}`;
}

export async function uploadBufferToR2(params: {
  buffer: Buffer;
  contentType: string;
  folder: string;
  filename: string;
}): Promise<{ publicUrl: string; r2Key: string }> {
  const cfg = getR2Config();
  if (!cfg) {
    throw new Error(
      'Cloudflare R2 is not configured. Check R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_BASE_URL.',
    );
  }

  const r2Key = buildR2Key(params.folder, params.filename, params.contentType);
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeRfc3986(cfg.bucketName)}/${r2Key
    .split('/')
    .map(encodeRfc3986)
    .join('/')}`;

  const { amzDate, dateStamp } = getAmzDate();
  const region = 'auto';
  const service = 's3';
  const payloadHash = sha256Hex(params.buffer);

  const canonicalHeaders =
    `content-type:${params.contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(`https://${host}${canonicalUri}`, {
    method: 'PUT',
    headers: {
      'Content-Type': params.contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
    body: new Uint8Array(params.buffer),
  });

  if (!response.ok) {
    const errText = (await response.text().catch(() => '')).slice(0, 180);
    throw new Error(`Cloudflare R2 upload failed (${response.status}): ${errText || 'rejected'}`);
  }

  return {
    publicUrl: `${cfg.publicBaseUrl}/${r2Key}`,
    r2Key,
  };
}

/**
 * Generates an AWS SigV4 presigned PUT URL for direct browser-to-R2 uploads
 * (used for MP4/WebM videos up to 100 MB so uploads bypass Netlify's 6 MB payload limit).
 */
export function createPresignedPutUrl(params: {
  contentType: string;
  folder: string;
  filename: string;
  expiresSeconds?: number;
}): { uploadUrl: string; publicUrl: string; r2Key: string } {
  const cfg = getR2Config();
  if (!cfg) {
    throw new Error(
      'Cloudflare R2 is not configured. Check R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_BASE_URL.',
    );
  }

  const r2Key = buildR2Key(params.folder, params.filename, params.contentType);
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeRfc3986(cfg.bucketName)}/${r2Key
    .split('/')
    .map(encodeRfc3986)
    .join('/')}`;

  const { amzDate, dateStamp } = getAmzDate();
  const region = 'auto';
  const service = 's3';
  const expires = Math.min(3600, Math.max(60, Math.floor(params.expiresSeconds ?? 900)));
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  // Query parameters MUST be sorted lexicographically by encoded key
  const queryParams: Array<[string, string]> = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${cfg.accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expires)],
    ['X-Amz-SignedHeaders', 'host'],
  ];

  const canonicalQueryString = queryParams
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join('&');

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    canonicalQueryString,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const uploadUrl = `https://${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
  return {
    uploadUrl,
    publicUrl: `${cfg.publicBaseUrl}/${r2Key}`,
    r2Key,
  };
}

/**
 * Decodes a validated image data URL (`data:image/webp;base64,...`) and uploads
 * it straight to Cloudflare R2 if configured; otherwise returns the original string.
 */
export async function uploadDataUrlIfR2Configured(
  dataUrl: string,
  folder: string,
  filename: string,
): Promise<{ url: string; r2Key: string }> {
  const match = /^data:(image\/(?:webp|jpeg|jpg|png|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim(),
  );
  if (!match || !isR2Configured()) {
    return { url: dataUrl, r2Key: '' };
  }

  const contentType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  const { publicUrl, r2Key } = await uploadBufferToR2({
    buffer,
    contentType,
    folder,
    filename,
  });
  return { url: publicUrl, r2Key };
}
