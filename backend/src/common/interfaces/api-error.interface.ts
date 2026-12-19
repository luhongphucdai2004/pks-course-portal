/** Lỗi của một ô nhập (field) khi validate thất bại. */
export interface FieldError {
  field: string;
  message: string;
}

/** Cấu trúc lỗi chung cho MỌI API. */
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  errors: FieldError[];
}
