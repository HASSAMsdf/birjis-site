// fib: later, behind a flag and NOT enabled (BRIEF). FIB does not document a signed callback: a callback would only be a signal, and the documented status query decides.
export const name = "fib";
export const enabled = () => false;
const off = async () => { throw new Error("fib_not_enabled"); };
export const createPayment = off, verifyReturn = off, verifyWebhook = off, getStatus = off, refund = off;
