import assert from "node:assert/strict";
import { readPublishAttempt } from "../lib/stream-auth";

const channelId = "abcdefghijklmnopqrstuvwxyz234567";
const token = "a".repeat(64);

function attempt(payload: Parameters<typeof readPublishAttempt>[0]) {
  return readPublishAttempt(payload);
}

assert.deepEqual(
  attempt({
    action: "publish",
    path: `live/${channelId}`,
    query: `token=${token}`,
  }),
  { channelId, token, version: 0 },
);

assert.deepEqual(
  attempt({
    action: "publish",
    path: `/live/${channelId}?token=${token}&v=2`,
    query: "",
  }),
  { channelId, token, version: 2 },
);

assert.deepEqual(
  attempt({
    action: "publish",
    path: `live/${channelId}%3Ftoken%3D${token}`,
    query: "",
  }),
  { channelId, token, version: 0 },
);

assert.deepEqual(
  attempt({
    action: "publish",
    path: `live/${channelId}/`,
    query: `token=${token}`,
  }),
  { channelId, token, version: 0 },
);

assert.equal(
  attempt({
    action: "read",
    path: `live/${channelId}`,
    query: `token=${token}`,
  }),
  null,
);

assert.equal(
  attempt({
    action: "publish",
    path: "live/short",
    query: `token=${token}`,
  }),
  null,
);

console.log("stream auth parser ok");
