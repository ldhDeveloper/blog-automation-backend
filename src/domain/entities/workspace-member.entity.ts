import { BaseEntity } from './base.entity';
import { WorkspaceRole } from './workspace.entity';

export class WorkspaceMember extends BaseEntity {
  constructor(
    id: string,
    private readonly workspaceId: string,
    private readonly userId: string,
    private readonly role: WorkspaceRole,
    private readonly isActive: boolean = true,
    private readonly joinedAt: Date = new Date(),
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  getWorkspaceId(): string {
    return this.workspaceId;
  }

  getUserId(): string {
    return this.userId;
  }

  getRole(): WorkspaceRole {
    return this.role;
  }

  getIsActive(): boolean {
    return this.isActive;
  }

  getJoinedAt(): Date {
    return this.joinedAt;
  }

  updateRole(role: WorkspaceRole): void {
    (this as any).role = role;
  }

  deactivate(): void {
    (this as any).isActive = false;
  }

  activate(): void {
    (this as any).isActive = true;
  }

  isOwner(): boolean {
    return this.role === WorkspaceRole.OWNER;
  }

  isAdmin(): boolean {
    return this.role === WorkspaceRole.ADMIN;
  }

  isEditor(): boolean {
    return this.role === WorkspaceRole.EDITOR;
  }

  isViewer(): boolean {
    return this.role === WorkspaceRole.VIEWER;
  }

  canManageMembers(): boolean {
    return this.isOwner() || this.isAdmin();
  }

  canViewMembers(): boolean {
    return this.isActive;
  }

  canEditContent(): boolean {
    return this.isOwner() || this.isAdmin() || this.isEditor();
  }

  canViewContent(): boolean {
    return this.isActive;
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof WorkspaceMember)) {
      return false;
    }
    return this.id === entity.id;
  }

  static create(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole
  ): WorkspaceMember {
    return new WorkspaceMember(
      crypto.randomUUID(),
      workspaceId,
      userId,
      role,
      true,
      new Date(),
      new Date(),
      new Date()
    );
  }
}
