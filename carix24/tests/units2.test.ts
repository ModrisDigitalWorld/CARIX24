import { describe, it, expect, vi } from "vitest";
import { SignJWT, generateKeyPair, exportJWK, createLocalJWKSet } from "jose";
import { parseCsv, toCsv, safeCell } from "@/lib/csv";
import { parseContent } from "@/lib/cms-format";
import { scoreOf, groupBySection, CHECKLIST } from "@/modules/inspections/inspections.rules";
import { buildAuthUrl, exchangeCode, newPkce, verifyIdToken } from "@/lib/google-core";
import { createHash } from "node:crypto";

describe("csv", () => {
  it("parses quotes, commas, newlines in quotes, escaped quotes, CRLF, BOM and blank lines", () => {
    expect(parseCsv('\uFEFFa,b,c\r\n1,"x, y","line1\nline2"\r\n\r\n"he said ""hi""",,3\r\n')).toEqual([["a", "b", "c"], ["1", "x, y", "line1\nline2"], ['he said "hi"', "", "3"]]);
  });
  it("handles a final line without newline and empty input", () => { expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]); expect(parseCsv("")).toEqual([]); });
  it("neutralises spreadsheet formulas", () => { for (const v of ["=1+1", "+cmd", "-2+3", "@SUM(A1)", "\tx"]) expect(safeCell(v)).toBe(`'${v}`); expect(safeCell("Honda")).toBe("Honda"); expect(safeCell(5)).toBe("5"); });
  it("quotes where needed and round-trips", () => { const rows = [["a", 'he said "hi"', "x,y", "l1\nl2"], ["1", "2", "3", "4"]]; expect(parseCsv(toCsv(rows))).toEqual(rows.map((r) => r.map(String))); expect(toCsv([["=HYPERLINK(1)"]])).toBe("'=HYPERLINK(1)\r\n"); });
});
describe("cms content", () => {
  it("builds headings, paragraphs and bullet lists", () => {
    expect(parseContent("## Title\n\nFirst line\nsecond line\n\n- one\n- two\n\nTail")).toEqual([{ type: "h", text: "Title" }, { type: "p", text: "First line second line" }, { type: "ul", items: ["one", "two"] }, { type: "p", text: "Tail" }]);
  });
  it("never interprets HTML (it stays plain text for React to escape)", () => { const b = parseContent("<script>alert(1)</script>"); expect(b).toEqual([{ type: "p", text: "<script>alert(1)</script>" }]); });
  it("ignores empty input", () => expect(parseContent(" \n\n ")).toEqual([]));
});
describe("inspection scoring", () => {
  it("ok=1 attention=0.5 fail=0", () => { expect(scoreOf([{ result: "ok" }, { result: "ok" }, { result: "ok" }, { result: "attention" }, { result: "fail" }])).toBe(70); expect(scoreOf([{ result: "fail" }])).toBe(0); expect(scoreOf([{ result: "ok" }])).toBe(100); expect(scoreOf([])).toBe(0); });
  it("groups by section keeping order, and ships a default checklist", () => { expect(groupBySection([{ section: "A", n: 1 }, { section: "B", n: 2 }, { section: "A", n: 3 }]).map((g) => [g.section, g.items.length])).toEqual([["A", 2], ["B", 1]]); expect(Object.keys(CHECKLIST).length).toBeGreaterThanOrEqual(5); });
});
describe("google oauth core", () => {
  it("pkce challenge is the SHA-256 of the verifier", () => { const p = newPkce(); expect(p.challenge).toBe(createHash("sha256").update(p.verifier).digest("base64url")); expect(newPkce().verifier).not.toBe(p.verifier); });
  it("auth url carries state, nonce, PKCE and the right scopes", () => {
    const u = new URL(buildAuthUrl({ authUrl: "https://accounts.google.com/o/oauth2/v2/auth", clientId: "cid", redirectUri: "https://x.test/cb", state: "S", nonce: "N", challenge: "C" }));
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ response_type: "code", client_id: "cid", redirect_uri: "https://x.test/cb", state: "S", nonce: "N", code_challenge: "C", code_challenge_method: "S256", scope: "openid email profile" });
  });
  const setup = async () => { const { publicKey, privateKey } = await generateKeyPair("RS256"); const jwk = { ...(await exportJWK(publicKey)), alg: "RS256", kid: "k1" }; return { privateKey, keys: createLocalJWKSet({ keys: [jwk] }) }; };
  const sign = (key: Parameters<SignJWT["sign"]>[0], claims: Record<string, unknown> = {}, o: { aud?: string; iss?: string; exp?: string; alg?: string } = {}) =>
    new SignJWT({ email: "Ann@Example.com", email_verified: true, name: "Ann", nonce: "N1", ...claims }).setProtectedHeader({ alg: o.alg ?? "RS256", kid: "k1" }).setSubject("sub-1").setIssuer(o.iss ?? "https://accounts.google.com").setAudience(o.aud ?? "cid").setIssuedAt().setExpirationTime(o.exp ?? "5m").sign(key);
  it("accepts a valid token and normalises the email", async () => { const { privateKey, keys } = await setup(); expect(await verifyIdToken(await sign(privateKey), { clientId: "cid", nonce: "N1", keys })).toEqual({ sub: "sub-1", email: "ann@example.com", emailVerified: true, name: "Ann" }); });
  it("accepts email_verified given as the string 'true' and rejects false", async () => { const { privateKey, keys } = await setup(); expect((await verifyIdToken(await sign(privateKey, { email_verified: "true" }), { clientId: "cid", nonce: "N1", keys })).emailVerified).toBe(true); expect((await verifyIdToken(await sign(privateKey, { email_verified: false }), { clientId: "cid", nonce: "N1", keys })).emailVerified).toBe(false); });
  it("rejects wrong audience, issuer, nonce, expiry, signer and algorithm", async () => {
    const { privateKey, keys } = await setup(), other = (await generateKeyPair("RS256")).privateKey, v = (t: string, nonce = "N1") => verifyIdToken(t, { clientId: "cid", nonce, keys });
    await expect(v(await sign(privateKey, {}, { aud: "someone-else" }))).rejects.toThrow(); await expect(v(await sign(privateKey, {}, { iss: "https://evil.test" }))).rejects.toThrow();
    await expect(v(await sign(privateKey), "DIFFERENT")).rejects.toThrow(/nonce/); await expect(v(await sign(privateKey, {}, { exp: "-1m" }))).rejects.toThrow(); await expect(v(await sign(other))).rejects.toThrow();
    await expect(v(await sign(new TextEncoder().encode("a".repeat(40)), {}, { alg: "HS256" }))).rejects.toThrow();
  });
  it("exchanges the code with the PKCE verifier and returns the id token", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ id_token: "abc" }), { status: 200 })); const o = { tokenUrl: "https://t.test/token", code: "CODE", verifier: "VER", clientId: "cid", clientSecret: "sec", redirectUri: "https://x.test/cb" };
    expect(await exchangeCode(o, f as never)).toBe("abc"); const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]; expect(url).toBe("https://t.test/token"); expect(Object.fromEntries(new URLSearchParams(String(init.body)))).toMatchObject({ grant_type: "authorization_code", code: "CODE", code_verifier: "VER", client_secret: "sec" });
    await expect(exchangeCode(o, (async () => new Response("no", { status: 400 })) as never)).rejects.toThrow(/400/); await expect(exchangeCode(o, (async () => new Response("{}", { status: 200 })) as never)).rejects.toThrow(/id_token/);
  });
});
