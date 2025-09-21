import { randomUUID } from 'crypto';

export class Id {
  private readonly value: string;

  constructor(value?: string) {
    this.value = value || randomUUID();
  }

  public getValue(): string {
    return this.value;
  }

  public equals(other: Id): boolean {
    return this.value === other.value;
  }

  public toString(): string {
    return this.value;
  }
}
