import { PipeTransform, Injectable, Logger } from '@nestjs/common';

@Injectable()
export class DebugBodyPipe implements PipeTransform {
  private readonly logger = new Logger(DebugBodyPipe.name);

  transform(value: any) {
    this.logger.log('=== DebugBodyPipe ===');
    this.logger.log('Raw Body Value:', JSON.stringify(value, null, 2));
    this.logger.log('Value Type:', typeof value);
    this.logger.log('Value Keys:', Object.keys(value || {}));
    this.logger.log('==================');
    
    return value;
  }
}

