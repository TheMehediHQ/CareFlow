import type { Role } from "@careflow/shared";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "./env";

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  branchId: string | null;
}

export const signAccessToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
};

export const verifyAccessToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.sub || !decoded.role || !decoded.email) {
    throw new Error("Invalid token payload");
  }
  return {
    sub: String(decoded.sub),
    email: String(decoded.email),
    role: decoded.role as Role,
    branchId: typeof decoded.branchId === "string" ? decoded.branchId : null,
  };
};
