export type ActionResult<T = undefined> =
  | { success: true; data: T; message?: string }
  | { success: false; message: string; data?: never };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return message ? { success: true, data, message } : { success: true, data };
}

export function fail(message: string): ActionResult<never> {
  return { success: false, message };
}

export function getErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi hệ thống'): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (typeof err === 'string' && err.length > 0) {
    return err;
  }
  return fallback;
}
