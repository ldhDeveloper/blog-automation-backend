export abstract class BaseQuery {
  public readonly timestamp: Date;

  constructor() {
    this.timestamp = new Date();
  }
}
