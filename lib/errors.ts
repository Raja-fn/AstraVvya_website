/**
 * Turns backend errors into the app's messages. Copied from the app's
 * lib/core/errors/error_mapper.dart and message_text.dart; an error carries
 * the key of its translated message, or the server's own words.
 */
import type enMessages from "../messages/en.json";

export type MsgKey = Extract<keyof typeof enMessages, `msg${string}`>;

export class AppError extends Error {
  readonly key?: MsgKey;
  /** The backend's code or hint, e.g. "phone_needed" or "bad_time". */
  readonly code?: string;

  constructor(
    message: { key: MsgKey } | { text: string },
    options: { code?: string; cause?: unknown } = {},
  ) {
    super("key" in message ? message.key : message.text, {
      cause: options.cause,
    });
    this.name = "AppError";
    this.key = "key" in message ? message.key : undefined;
    this.code = options.code;
  }
}

export const HINTS: Record<string, MsgKey> = {
  insufficient_balance: "msgInsufficientBalance",
  astrologer_unavailable: "msgAstrologerUnavailable",
  already_open: "msgAlreadyOpen",
  no_birth_details: "msgNoBirthDetails",
  self: "msgSelfChat",
  not_open: "msgNotOpen",
  busy: "msgBusy",
  not_verified: "msgNotVerified",
  not_ratable: "msgNotRatable",
  pack_unavailable: "msgPackUnavailable",
  amount_out_of_range: "msgAmountRange",
  coupon_invalid: "msgCouponInvalid",
  coupon_min_amount: "msgCouponMin",
  coupon_used: "msgCouponUsed",
  empty_cart: "msgEmptyCart",
  too_many_items: "msgTooManyItems",
  unknown_product: "msgUnknownProduct",
  out_of_stock: "msgOutOfStock",
  bad_address: "msgBadAddress",
  payments_not_configured: "msgPaymentsOff",
  unknown_package: "msgPoojaUnavailable",
  own_package: "msgPoojaOwn",
  bad_time: "msgPoojaBadTime",
  bad_details: "msgPoojaBadDetails",
  note_required: "msgPoojaNoteRequired",
  not_pending: "msgPoojaNotPending",
  not_confirmed: "msgPoojaNotConfirmed",
  premium_required: "msgPremiumRequired",
  pass_unavailable: "msgPassUnavailable",
  token_taken: "msgTokenTaken",
  premium_not_configured: "msgPremiumOff",
};

const AUTH: Record<string, MsgKey> = {
  otp_expired: "msgOtpExpired",
  over_request_rate_limit: "msgTooManyAttempts",
  over_sms_send_rate_limit: "msgTooManyAttempts",
  phone_provider_disabled: "msgPhoneOff",
  signup_disabled: "msgPhoneOff",
  sms_send_failed: "msgSmsFailed",
  validation_failed: "msgCheckPhone",
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const str = (v: unknown): string | undefined =>
  typeof v === "string" && v !== "" ? v : undefined;

/** What a server function answered when it failed. */
export interface FunctionFailure {
  status: number;
  code?: string;
  message?: string;
}

export function mapFunctionFailure(f: FunctionFailure): AppError {
  const { status, code, message } = f;
  const options = { code, cause: f };
  if (status === 400 && code === "phone_needed") {
    return new AppError({ key: "msgPhoneNeeded" }, options);
  }
  if (status === 400 || status === 503) {
    const known = code ? HINTS[code] : undefined;
    if (known) return new AppError({ key: known }, options);
    if (message) return new AppError({ text: message }, options);
  }
  if (status === 422) return new AppError({ key: "msgMatchNeedsTime" }, options);
  if (status === 401) return new AppError({ key: "msgSignInAgain" }, options);
  return new AppError({ key: "msgGeneric" }, options);
}

export function mapError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  if (!isObject(e)) return new AppError({ key: "msgGeneric" }, { cause: e });

  const name = str(e.name) ?? "";
  const message = str(e.message) ?? "";
  if (
    name === "TimeoutError" ||
    name === "AbortError" ||
    name === "AuthRetryableFetchError" ||
    name === "FunctionsFetchError" ||
    /failed to fetch|networkerror|load failed|fetch failed/i.test(message)
  ) {
    return new AppError({ key: "msgOffline" }, { cause: e });
  }
  const code = str(e.code);
  if (e.__isAuthError === true) {
    return new AppError(
      { key: (code && AUTH[code]) || "msgSignInFailed" },
      { code, cause: e },
    );
  }
  // Database functions name the problem in the hint.
  const hint = str(e.hint);
  if (hint && HINTS[hint]) {
    return new AppError({ key: HINTS[hint] }, { code: hint, cause: e });
  }
  if (code === "23514") {
    return new AppError({ key: "msgBadBirthDetails" }, { code, cause: e });
  }
  if (code === "42501" || code === "PGRST301") {
    return new AppError({ key: "msgSignInAgain" }, { code, cause: e });
  }
  return new AppError({ key: "msgGeneric" }, { code, cause: e });
}
