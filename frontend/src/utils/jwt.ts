export const decodeJwt = (token: string | null): any => {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    const decodedPayload = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodedPayload);
  } catch (error) {
    console.error('Error decoding JWT:', error);
    return null;
  }
};
export const isTokenExpired = (token: string | null, bufferSeconds = 60): boolean => {
  if (!token) return true;
  const payload = decodeJwt(token);
  if (!payload || !payload.exp) return true;
  const expirationTime = payload.exp * 1000;
  const currentTime = Date.now();
  return currentTime >= expirationTime - bufferSeconds * 1000;
};

export const getTokenExpirationTime = (token: string | null): number | null => {
  if (!token) return null;
  
  const payload = decodeJwt(token);
  if (!payload || !payload.exp) return null;
  
  return payload.exp * 1000;
};