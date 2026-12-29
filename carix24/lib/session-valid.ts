/** A session is revoked if it was issued before the account's last password change (or carries no issue time). */
export const sessionRevoked = (iat: number | undefined, passwordChangedAt: Date | null | undefined) => !!passwordChangedAt && (iat === undefined || iat < Math.floor(passwordChangedAt.getTime() / 1000));
