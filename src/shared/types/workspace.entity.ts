import { BaseEntity } from './base.entity';

export enum WorkspaceRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
}

export class Workspace extends BaseEntity {
  constructor(
    id: string,
    private readonly name: string,
    private readonly description: string | null,
    private readonly slug: string,
    private readonly ownerId: string,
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

  getOwnerId(): string {
    return this.ownerId;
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

  toDrizzle() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      slug: this.slug,
      owner_id: this.ownerId,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  static create(
    name: string,
    description: string | null,
    slug: string,
    ownerId: string
  ): Workspace {
    return new Workspace(
      crypto.randomUUID(),
      name,
      description,
      slug,
      ownerId,
      true,
      new Date(),
      new Date()
    );
  }
}
