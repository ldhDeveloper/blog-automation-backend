export abstract class BaseResponseDto {
  public readonly timestamp: Date;

  constructor() {
    this.timestamp = new Date();
  }
}
