import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseDto<T = any> {
  @ApiProperty({ description: '성공 여부' })
  success: boolean;

  @ApiProperty({ description: '응답 데이터' })
  data: T | null;

  @ApiProperty({ description: '응답 메시지', required: false })
  message?: string;

  @ApiProperty({ 
    description: '에러 정보', 
    required: false,
    example: { code: 'ERROR_CODE', description: '에러 설명' }
  })
  error?: {
    code: string;
    description: string;
  };
}

export class SuccessResponseDto<T = any> {
  @ApiProperty({ description: '성공 여부', example: true })
  success: true;

  @ApiProperty({ description: '응답 데이터' })
  data: T;

  @ApiProperty({ description: '응답 메시지', required: false })
  message?: string;
}

export class ErrorResponseDto {
  @ApiProperty({ description: '성공 여부', example: false })
  success: false;

  @ApiProperty({ description: '응답 데이터', example: null })
  data: null;

  @ApiProperty({ description: '에러 메시지' })
  message: string;

  @ApiProperty({ 
    description: '에러 정보',
    example: { code: 'ERROR_CODE', description: '에러 설명' }
  })
  error: {
    code: string;
    description: string;
  };
}
