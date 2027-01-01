import { readPublishAttempt } from "../lib/stream-auth";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

const channelId = "abcdefghijklmnopqrstuvwxyz234567";
const token = "a".repeat(64);

function attempt(payload: Parameters<typeof readPublishAttempt>[0]) {
  return readPublishAttempt(payload);
}

const mediaMtx = attempt({
  action: "publish",
  path: `live/${channelId}`,
  query: `token=${token}`,
});
assert(mediaMtx?.channelId === channelId, "MediaMTX path + query token ska godkännas");
assert(mediaMtx?.token === token, "MediaMTX query token ska läsas");
assert(mediaMtx?.version === 0, "Saknad version ska bli 0");

const embedded = attempt({
  action: "publish",
  path: `live/${channelId}?token=${token}&v=2`,
});
assert(embedded?.token === token, "Token i sökvägen ska läsas");
assert(embedded?.version === 2, "Version i sökvägen ska läsas");

const encoded = attempt({
  action: "publish",
  path: `live/${channelId}%3Ftoken=${token}`,
});
assert(encoded?.channelId === channelId, "%3F i sökvägen ska avkodas");
assert(encoded?.token === token, "Token efter avkodad %3F ska läsas");

const trailing = attempt({
  action: "publish",
  path: `/live/${channelId}/`,
  query: `token=${token}`,
});
assert(trailing?.channelId === channelId, "Inledande och avslutande snedstreck ska ignoreras");

const password = attempt({
  action: "publish",
  path: `live/${channelId}`,
  password: token,
});
assert(password?.token === token, "Token i password ska läsas");

assert(
  attempt({ action: "publish", path: `live/${channelId}` })?.token === "",
  "Publicering utan token ska parsas men sakna token",
);
assert(attempt({ action: "read", path: `live/${channelId}`, query: `token=${token}` }) === null, "Read är inte publish");
assert(attempt({ action: "publish", path: channelId, query: `token=${token}` }) === null, "Sökväg utan live/ ska nekas");

console.log("stream-auth parser tests ok");
