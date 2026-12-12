// Prints a new private signing key for GATEHOUSE_SIGNING_KEY, as one line of JSON.
// Keep it secret: anyone holding it can mint tokens the API will accept.
import { randomUUID } from "node:crypto";
import { exportJWK, generateKeyPair } from "jose";

const { privateKey } = await generateKeyPair("RS256", { modulusLength: 2048, extractable: true });
const jwk = await exportJWK(privateKey);
console.log(JSON.stringify({ ...jwk, kid: randomUUID().slice(0, 8), alg: "RS256", use: "sig" }));
