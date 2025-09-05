import { BaseEntity } from './base.entity';

export enum WorkspaceRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  EDITOR = 'editor',
  VIEWER = 'viewer',
}

export class Workspace extends BaseEntity {
  constructor(
    id: string,
    private readonly name: string,
    private readonly description: string | null,
    private readonly slug: string,
    private readonly isActive: boolean = true,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  getName(): string {
    return this.name;
  }

  getDescription(): string | null {
    return this.description;
  }

  getSlug(): string {
    return this.slug;
  }

  getIsActive(): boolean {
    return this.isActive;
  }

  updateName(name: string): void {
    (this as any).name = name;
  }

  updateDescription(description: string | null): void {
    (this as any).description = description;
  }

  updateSlug(slug: string): void {
    (this as any).slug = slug;
  }

  deactivate(): void {
    (this as any).isActive = false;
  }

  activate(): void {
    (this as any).isActive = true;
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Workspace)) {
      return false;
    }
    return this.id === entity.id;
  }

  static create(
    name: string,
    description: string | null,
    slug: string
  ): Workspace {
    return new Workspace(
      crypto.randomUUID(),
      name,
      description,
      slug,
      true,
      new Date(),
      new Date()
    );
  }
}
