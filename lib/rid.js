import { createHash } from "node:crypto";

// 固定前缀。剔除时只认 source=reported 且 rid 符合下面整段格式的行。
export const RID_PREFIX = "orca-agy:";
export const RID_RE = /^orca-agy:[0-9a-f]{64}:[0-9]+$/;

export function makeRid(slotReal, conversationId, step) {
  const digest = createHash("sha256")
    .update(`${slotReal}\0${conversationId}\0${step}`)
    .digest("hex");
  return `${RID_PREFIX}${digest}:${step}`;
}
