export abstract class BaseCommand {
  public readonly timestamp: Date;

  constructor() {
    this.timestamp = new Date();
  }
}
