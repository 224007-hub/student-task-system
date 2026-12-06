// Supabase Auth error codes -> readable text
const AUTH_MESSAGES = {
  invalid_credentials: "Incorrect email or password.",
  user_already_exists: "An account with this email already exists.",
  email_exists: "An account with this email already exists.",
  email_not_confirmed: "Please confirm your email first (check your inbox), then log in.",
  weak_password: "Password must be at least 6 characters.",
  validation_failed: "Please enter a valid email address.",
  email_address_invalid: "Please enter a valid email address.",
  over_email_send_rate_limit: "Too many sign-up emails sent. Wait a minute and try again.",
  over_request_rate_limit: "Too many attempts. Please wait a moment and try again.",
};

/** Turns Supabase Auth / Edge Function / database errors into readable text. */
export function friendlyError(err) {
  if (!err) return "Something went wrong.";
  if (err.code && AUTH_MESSAGES[err.code]) return AUTH_MESSAGES[err.code];

  const msg = err.message || "";
  if (/invalid login credentials/i.test(msg)) return AUTH_MESSAGES.invalid_credentials;
  if (/already registered/i.test(msg)) return AUTH_MESSAGES.user_already_exists;
  if (/email not confirmed/i.test(msg)) return AUTH_MESSAGES.email_not_confirmed;
  if (/failed to fetch|networkerror/i.test(msg)) {
    return "Network error. Check your connection and the values in .env.local.";
  }
  if (/relation .*tasks.* does not exist/i.test(msg)) {
    return "The tasks table is missing. Run the SQL in supabase/migrations first.";
  }
  return msg || "Something went wrong.";
}
