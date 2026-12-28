/** Defaults that were once committed to the public repository, so anyone can forge tokens with them. */
const PUBLIC_SECRETS = ['fly_edu_secret', 'fly_edu_super_secret_key_change_in_production'];

export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (process.env.NODE_ENV === 'production' && (!secret || PUBLIC_SECRETS.includes(secret))) {
    throw new Error('JWT_SECRET must be set to a private value in production');
  }
  return secret || PUBLIC_SECRETS[0];
}
