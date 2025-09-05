import { BaseEntity } from './base.entity';

export class User extends BaseEntity {
  constructor(
    id: string,
    private readonly email: string,
    private readonly name: string | null,
    private readonly avatar: string | null = null,
    private readonly bio: string | null = null,
    private readonly phone: string | null = null,
    private readonly isActive: boolean = true,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  getEmail(): string {
    return this.email;
  }

  getName(): string | null {
    return this.name;
  }

  getAvatar(): string | null {
    return this.avatar;
  }

  getBio(): string | null {
    return this.bio;
  }

  getPhone(): string | null {
    return this.phone;
  }

  getIsActive(): boolean {
    return this.isActive;
  }

  updateName(name: string | null): void {
    (this as any).name = name;
  }

  updateAvatar(avatar: string | null): void {
    (this as any).avatar = avatar;
  }

  updateBio(bio: string | null): void {
    (this as any).bio = bio;
  }

  updatePhone(phone: string | null): void {
    (this as any).phone = phone;
  }

  deactivate(): void {
    (this as any).isActive = false;
  }

  activate(): void {
    (this as any).isActive = true;
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof User)) {
      return false;
    }
    return this.id === entity.id;
  }

  static create(
    email: string,
    name: string | null = null
  ): User {
    return new User(
      crypto.randomUUID(),
      email,
      name,
      null,
      null,
      null,
      true,
      new Date(),
      new Date()
    );
  }
}
