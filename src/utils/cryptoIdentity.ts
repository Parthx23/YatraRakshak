/**
 * Non-PII Cryptographic Commitment & Simulated Ethereum Verification Registry.
 * NEVER places raw identity documents or raw personal details on-chain.
 */

export async function generateIdentityCommitmentHash(payload: {
  touristIdCode: string;
  issuingAuthority: string;
  visitStartDate: string;
  visitEndDate: string;
  salt: string;
}): Promise<string> {
  const canonical = `${payload.touristIdCode}|${payload.issuingAuthority}|${payload.visitStartDate}|${payload.visitEndDate}|${payload.salt}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(canonical);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return (
      '0x' +
      Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    );
  }
  // Fallback deterministic hash for non-subtle environments
  let hash = 2166136261;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return '0x' + Math.abs(hash).toString(16).padStart(64, 'a');
}

export function generateSimulatedEthereumTx(commitmentHash: string): string {
  const clean = commitmentHash.replace(/^0x/, '').slice(0, 48);
  return `0xsim${clean.padEnd(60, '7').slice(0, 60)}`;
}

export function generateTouristIdCode(): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `TYR${num}`;
}

export function generateShareToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let token = 'YR-';
  const array = new Uint8Array(18);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < array.length; i++) array[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < array.length; i++) {
    token += chars[array[i] % chars.length];
  }
  return token;
}

export function generateIncidentRefId(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `INC-${num}`;
}
