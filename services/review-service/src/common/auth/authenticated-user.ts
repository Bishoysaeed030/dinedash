export interface AuthenticatedUser {
  sub: string;
  id: string;
  email?: string;
  name?: string;
  role?: string;
}

export interface JwtPayload {
  sub: string;
  email?: string;
  name?: string;
  role?: string;
}
