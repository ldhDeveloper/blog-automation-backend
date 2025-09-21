export interface ApiResponse<T = any> {
  success: boolean;
  data: T | null;
  message?: string;
  error?: {
    code: string;
    description: string;
  };
}

export interface SuccessResponse<T = any> extends ApiResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ErrorResponse extends ApiResponse<null> {
  success: false;
  data: null;
  message: string;
  error: {
    code: string;
    description: string;
  };
}
