import { describe, it, expect, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import { sendEmail } from "@/lib/email";
import { escapeHtml, toHtml } from "@/lib/email-format";
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("email formatting", () => {
  it("escapes HTML so user text cannot inject markup", () => { expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;"); expect(toHtml("a<b>\nc")).toContain("a&lt;b&gt;<br>c"); });
});
describe("sendEmail", () => {
  it("does nothing (returns false) when Resend is not configured", async () => { vi.stubEnv("RESEND_API_KEY", ""); const f = vi.fn(); vi.stubGlobal("fetch", f); expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toBe(false); expect(f).not.toHaveBeenCalled(); });
  it("posts the expected request to Resend", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test"); vi.stubEnv("RESEND_FROM", "Carix24 <no-reply@x.test>"); const f = vi.fn(async () => new Response("{}", { status: 200 })); vi.stubGlobal("fetch", f);
    expect(await sendEmail({ to: "a@b.co", subject: "Hello", text: "Line <1>" })).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]; expect(url).toBe("https://api.resend.com/emails"); expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    expect(JSON.parse(init.body as string)).toMatchObject({ from: "Carix24 <no-reply@x.test>", to: ["a@b.co"], subject: "Hello", text: "Line <1>" }); expect(JSON.parse(init.body as string).html).toContain("Line &lt;1&gt;");
  });
  it("throws when Resend rejects", async () => { vi.stubEnv("RESEND_API_KEY", "k"); vi.stubEnv("RESEND_FROM", "f@x.test"); vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 422 }))); await expect(sendEmail({ to: "a@b.co", subject: "s", text: "t" })).rejects.toThrow(/422/); });
});
