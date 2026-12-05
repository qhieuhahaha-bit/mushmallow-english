/** Maps Supabase Auth error codes to Vietnamese messages. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Email hoặc mật khẩu chưa đúng.",
  email_not_confirmed: "Email này chưa được xác nhận. Mở thư xác nhận trong hộp thư (kể cả mục Spam) rồi thử lại.",
  user_already_exists: "Email này đã có tài khoản. Hãy đăng nhập hoặc đặt lại mật khẩu.",
  email_exists: "Email này đã có tài khoản. Hãy đăng nhập hoặc đặt lại mật khẩu.",
  weak_password: "Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự, có cả chữ và số.",
  same_password: "Mật khẩu mới cần khác mật khẩu cũ.",
  over_email_send_rate_limit: "Hệ thống vừa gửi quá nhiều email. Vui lòng đợi vài phút rồi thử lại.",
  over_request_rate_limit: "Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.",
  signup_disabled: "Hiện chưa mở đăng ký tài khoản mới.",
  session_not_found: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  otp_expired: "Liên kết đã hết hạn hoặc đã được dùng. Hãy yêu cầu liên kết mới.",
};

export function authErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return "Đã có lỗi xảy ra. Vui lòng thử lại.";
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  return "Đã có lỗi xảy ra. Vui lòng thử lại sau ít phút.";
}

export const AUTH_NOT_CONFIGURED =
  "Tính năng tài khoản chưa được bật trên máy chủ này. Bạn vẫn có thể xem bài học mà không cần đăng nhập.";
