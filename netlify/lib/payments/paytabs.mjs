// paytabs: later, behind a flag and NOT enabled (BRIEF). PayTabs via its Iraqi partner Amwal: optional yearly 'Repeat Billing' only after the owner confirms it in writing with their sales team.
export const name = "paytabs";
export const enabled = () => false;
const off = async () => { throw new Error("paytabs_not_enabled"); };
export const createPayment = off, verifyReturn = off, verifyWebhook = off, getStatus = off, refund = off;
