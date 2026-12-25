/** Supabase Auth hata kodlarını kullanıcıya gösterilecek Türkçe mesaja çevirir. */
export function authErrorMessage(error: { code?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "E-posta ya da şifre yanlış.";
    case "email_not_confirmed":
      return "E-postanız henüz doğrulanmamış. Gelen kutunuzdaki bağlantıya basın.";
    case "user_already_exists":
    case "email_exists":
      return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.";
    case "weak_password":
      return "Şifre çok zayıf. Daha uzun ve tahmin edilmesi zor bir şifre seçin.";
    case "email_address_invalid":
    case "validation_failed":
      return "E-posta adresi geçerli görünmüyor.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.";
    case "signup_disabled":
      return "Yeni kayıtlar şu an kapalı.";
    default:
      return "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
  }
}
