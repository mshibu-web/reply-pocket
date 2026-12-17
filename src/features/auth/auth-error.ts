/** Supabaseの認証のエラーコードを、画面に表示する文言に変換する。 */
export function toAuthErrorMessage(code: string | undefined): string {
  switch (code) {
    // アカウントの有無を推測されないよう、どちらが違うかは示さない。
    case "invalid_credentials":
      return "メールアドレスまたはパスワードが違います。";
    case "user_already_exists":
    case "email_exists":
      return "このメールアドレスは登録できません。登録済みの場合はログインしてください。";
    case "email_address_invalid":
      return "このメールアドレスは使えません。別のメールアドレスを入力してください。";
    case "weak_password":
      return "パスワードが推測されやすいため使えません。別のパスワードを入力してください。";
    case "same_password":
      return "現在と違うパスワードを入力してください。";
    case "signup_disabled":
      return "現在、新規登録を受け付けていません。";
    case "over_request_rate_limit":
      return "試行が多すぎます。5分ほど待ってから、もう一度お試しください。";
    default:
      return "処理できませんでした。時間をおいて、もう一度お試しください。";
  }
}
