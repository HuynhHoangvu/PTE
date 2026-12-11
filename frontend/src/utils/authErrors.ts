import axios from 'axios';

export function formatAuthError(error: unknown, language: 'vi' | 'en'): string {
  const vi = language === 'vi';
  const generic = vi ? 'Đã xảy ra lỗi. Vui lòng thử lại.' : 'Something went wrong. Please try again.';
  if (!axios.isAxiosError(error)) return generic;
  if (!error.response) {
    return vi ? 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.'
      : 'Could not reach the server. Check your connection and try again.';
  }

  const message = error.response.data?.message;
  if (Array.isArray(message)) {
    return vi ? 'Vui lòng kiểm tra thông tin đã nhập và thử lại.'
      : 'Check the information you entered and try again.';
  }
  if (typeof message !== 'string') return generic;

  if (/invalid credentials|wrong password|user not found/i.test(message)) {
    return vi ? 'Email hoặc mật khẩu không chính xác.' : 'Incorrect email or password.';
  }
  if (/email already|email must be unique/i.test(message)) {
    return vi ? 'Email này đã được đăng ký.' : 'This email is already registered.';
  }
  if (message.includes('chỉ đăng nhập bằng Google')) {
    return vi ? 'Tài khoản này dùng đăng nhập Google.' : 'Use Google to sign in to this account.';
  }
  if (message.includes('đã bị khóa')) {
    return vi ? 'Tài khoản này đã bị khóa hoặc vô hiệu hóa.' : 'This account has been locked or disabled.';
  }
  if (message.includes('GOOGLE_CLIENT_ID')) {
    return vi ? 'Máy chủ chưa cấu hình đăng nhập Google.' : 'Google sign-in is not configured on this server.';
  }
  if (message.includes('Token Google không hợp lệ')) {
    return vi ? 'Đăng nhập Google thất bại. Vui lòng thử lại.' : 'Google sign-in failed. Please try again.';
  }
  if (message.includes('Google không có email')) {
    return vi ? 'Tài khoản Google không cung cấp email.' : 'Your Google account did not provide an email address.';
  }
  if (message.includes('gắn với tài khoản Google khác')) {
    return vi ? 'Email này đã liên kết với tài khoản Google khác.' : 'This email is linked to a different Google account.';
  }
  return generic;
}
