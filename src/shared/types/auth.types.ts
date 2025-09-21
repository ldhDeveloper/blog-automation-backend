export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  role: UserRole;
  workspaceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  OWNER = 'owner',
  MEMBER = 'member',
  ADMIN = 'admin',
}

export interface AuthPayload {
  sub: string;
  email: string;
  role: UserRole;
  workspaceId?: string;
  iat?: number;
  exp?: number;
}

export interface AuthContext {
  user: User;
  workspaceId?: string;
  permissions: string[];
}
