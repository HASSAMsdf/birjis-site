// One interface for every gateway (BRIEF: workstream_sections_payments):
//   createPayment({payment, user, section, returnUrls}) -> {redirectUrl, txn}
//   verifyReturn(url)           -> {ref, txn, signed} from the return (never trusted for money: the status is re-queried)
//   verifyWebhook(req, raw)     -> {eventId, ref, txn, kind, signed} or throws (signature / JWT checked when the gateway documents one)
//   `signed` says whether the source was authenticated; a txn from an unsigned source is never bound to a payment (security review M3).
//   getStatus(payment)          -> {status: "paid"|"failed"|"pending", amount, currency, txn, ref}   (the source of truth)
//   refund(payment)             -> {ok}
// The money decision is always settlePayment(ref, await adapter.getStatus(payment)) in commerce.mjs.
import * as mock from "./mock.mjs"; import * as zaincash from "./zaincash.mjs"; import * as qicard from "./qicard.mjs"; import * as fib from "./fib.mjs"; import * as paytabs from "./paytabs.mjs";
const ALL = { mock, zaincash, qicard, fib, paytabs };
export const adapter = (name) => (Object.hasOwn(ALL, name) ? ALL[name] : null);
export const enabledProviders = (ctx = {}) => Object.entries(ALL).filter(([, a]) => a.enabled(ctx)).map(([n]) => n);
