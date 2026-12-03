// Is a section ready to be sold on this deploy? (requirements R080) build/paid/ready.json is written by tools/pages/paid.mjs
// next to the paid bundle and holds counts only. Tests set globalThis.__BIRJIS_TEST_PAID and get its summary instead.
import READY from "../../build/paid/ready.json" with { type: "json" };
import { summarize } from "./paid_summary.mjs";
export const paidSummary = () => (globalThis.__BIRJIS_TEST_PAID ? summarize(globalThis.__BIRJIS_TEST_PAID) : READY);
export const sectionReady = (id) => !!paidSummary().sections?.[id]?.ready;
