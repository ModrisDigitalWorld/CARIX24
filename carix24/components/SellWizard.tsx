"use client";
import {
  cloneElement,
  isValidElement,
  useId,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { CITIES, COLOURS } from "@/config/site";
import {
  DOC_KINDS,
  DOC_LABELS,
  INSURANCE_TYPES,
  MAX_DOC_BYTES,
  MAX_PHOTO_BYTES,
  MULTI_PHOTO_LIMITS,
  PHOTO_CATEGORIES,
  PHOTO_LABELS,
  REQUIRED_DOCS,
  REQUIRED_PHOTOS,
} from "@/config/sell";
import {
  listModelsAction,
  listVariantsAction,
  photoSignatureAction,
  registerPhotoAction,
  removePhotoAction,
  saveDraftAction,
  submitDraftAction,
} from "@/app/actions/sell";

export interface Initial {
  fields: Record<string, string>;
  photos: { category: string; publicId: string; url: string }[];
  docs: { kind: string; size: number }[];
}
type Opt = { id: string; name: string };
const STEPS = [
  "Car",
  "Details",
  "Price & location",
  "Photos",
  "Documents",
  "Review",
];
const NEED: Record<number, [string, string][]> = {
  0: [
    ["brandId", "brand"],
    ["modelId", "model"],
    ["variantId", "variant"],
    ["manufacturingYear", "manufacturing year"],
    ["registrationYear", "registration year"],
  ],
  1: [
    ["registrationNumber", "registration number"],
    ["kmDriven", "kilometres driven"],
    ["ownershipCount", "ownership"],
    ["colour", "colour"],
    ["insuranceType", "insurance type"],
  ],
  2: [
    ["expectedPrice", "expected price"],
    ["city", "city"],
  ],
};
const inp = "w-full rounded-lg border px-3 py-2";
/** Label tied to its control with htmlFor, so the accessible name is just the label text (not every option inside a select). */
const Lbl = ({ t, children }: { t: string; children: React.ReactNode }) => {
  const id = useId();
  return (
    <div className="block text-sm font-medium">
      <label htmlFor={id}>{t}</label>
      <div className="mt-1 font-normal">
        {isValidElement(children)
          ? cloneElement(children as React.ReactElement<{ id?: string }>, {
              id,
            })
          : children}
      </div>
    </div>
  );
};

export default function SellWizard({
  draftId,
  initial,
  brands,
  hubs,
  models0,
  variants0,
  dashboardHref,
  editing,
}: {
  draftId: string;
  initial: Initial;
  brands: Opt[];
  hubs: { id: string; name: string; city: string }[];
  models0: Opt[];
  variants0: (Opt & { fuel: string; transmission: string })[];
  dashboardHref: string;
  editing?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0),
    [f, setF] = useState(initial.fields),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [, start] = useTransition();
  const [models, setModels] = useState(models0),
    [variants, setVariants] = useState(variants0),
    [photos, setPhotos] = useState(initial.photos),
    [docs, setDocs] = useState(initial.docs);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const thisYear = new Date().getFullYear();

  const patch = () => {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(f))
      if (v !== "")
        o[k] =
          k === "features"
            ? v
                .split(/[\n,]/)
                .map((s) => s.trim())
                .filter(Boolean)
            : v;
    return o;
  };
  const next = async () => {
    const miss = (NEED[step] ?? []).filter(([k]) => !f[k]).map(([, l]) => l);
    if (miss.length) return setErr(`Please fill: ${miss.join(", ")}`);
    setBusy(true);
    setErr("");
    const r = await saveDraftAction(draftId, patch());
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setStep(step + 1);
    window.scrollTo({ top: 0 });
  };
  const pickBrand = async (id: string) => {
    setF((p) => ({ ...p, brandId: id, modelId: "", variantId: "" }));
    setModels([]);
    setVariants([]);
    if (id) {
      const r = await listModelsAction(id);
      if (r.ok) setModels(r.data);
    }
  };
  const pickModel = async (id: string) => {
    setF((p) => ({ ...p, modelId: id, variantId: "" }));
    setVariants([]);
    if (id) {
      const r = await listVariantsAction(id);
      if (r.ok) setVariants(r.data);
    }
  };

  const uploadPhoto = async (category: string, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setErr("Choose an image file");
    if (file.size > MAX_PHOTO_BYTES)
      return setErr("Photo is too large (maximum 8 MB)");
    setBusy(true);
    setErr("");
    try {
      const sig = await photoSignatureAction(draftId, category);
      if (!sig.ok) throw new Error(sig.error);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", sig.data.apiKey);
      fd.append("timestamp", String(sig.data.timestamp));
      fd.append("folder", sig.data.folder);
      fd.append("allowed_formats", sig.data.allowedFormats);
      fd.append("signature", sig.data.signature);
      const up = await fetch(sig.data.uploadUrl, { method: "POST", body: fd }),
        j = await up.json();
      if (!up.ok) throw new Error(j.error?.message ?? "Upload failed");
      const reg = await registerPhotoAction(draftId, category, j.public_id);
      if (!reg.ok) throw new Error(reg.error);
      setPhotos(reg.data);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const uploadMany = async (category: string, files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files);
    for (const f of MULTI_PHOTO_LIMITS[category] ? list : list.slice(0, 1))
      await uploadPhoto(category, f);
  };
  const removePhoto = async (publicId: string) => {
    const r = await removePhotoAction(draftId, publicId);
    if (r.ok) setPhotos(r.data);
    else setErr(r.error);
  };
  const uploadDoc = async (kind: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_DOC_BYTES)
      return setErr("File is too large (maximum 4 MB)");
    setBusy(true);
    setErr("");
    const fd = new FormData();
    fd.append("draftId", draftId);
    fd.append("kind", kind);
    fd.append("file", file);
    try {
      const res = await fetch("/api/v1/vehicle-documents", {
          method: "POST",
          body: fd,
        }),
        j = await res.json();
      if (!res.ok || !j.success) throw new Error(j.message ?? "Upload failed");
      setDocs(j.data.documents);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const submit = async () => {
    setBusy(true);
    setErr("");
    const r = await saveDraftAction(draftId, patch());
    if (!r.ok) {
      setBusy(false);
      return setErr(r.error);
    }
    const s = await submitDraftAction(draftId);
    setBusy(false);
    if (!s.ok) return setErr(s.error);
    start(() => router.push(`${dashboardHref}?submitted=1`));
  };

  const missingPhotos = REQUIRED_PHOTOS.filter(
      (c) => !photos.some((p) => p.category === c),
    ),
    missingDocs = REQUIRED_DOCS.filter((k) => !docs.some((d) => d.kind === k));
  const Sel = ({
    k,
    opts,
    ph,
    id,
  }: {
    k: string;
    opts: string[];
    ph: string;
    id?: string;
  }) => (
    <select
      id={id}
      value={f[k] ?? ""}
      onChange={(e) => set(k, e.target.value)}
      className={inp}
    >
      <option value="">{ph}</option>
      {opts.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <ol className="mb-6 flex flex-wrap gap-2 text-sm" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`rounded-full px-3 py-1 ${i === step ? "bg-brand text-white" : i < step ? "bg-brand-light text-brand-dark" : "bg-slate-200 text-slate-600"}`}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      <div className="space-y-4 rounded-2xl border bg-white p-6">
        {editing && (
          <p
            className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800"
            data-testid="editing-banner"
          >
            You are editing a listing you already submitted. When you submit, it
            goes back to our team for review.
          </p>
        )}
        {err && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {err}
          </p>
        )}
        {step === 0 && (
          <>
            <Lbl t="Brand">
              <select
                value={f.brandId ?? ""}
                onChange={(e) => pickBrand(e.target.value)}
                className={inp}
              >
                <option value="">Select brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Lbl>
            <Lbl t="Model">
              <select
                value={f.modelId ?? ""}
                onChange={(e) => pickModel(e.target.value)}
                disabled={!f.brandId}
                className={inp}
              >
                <option value="">Select model</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </Lbl>
            <Lbl t="Variant">
              <select
                value={f.variantId ?? ""}
                onChange={(e) => set("variantId", e.target.value)}
                disabled={!f.modelId}
                className={inp}
              >
                <option value="">Select variant</option>
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} · {v.fuel} · {v.transmission}
                  </option>
                ))}
              </select>
            </Lbl>
            <div className="grid gap-4 sm:grid-cols-2">
              <Lbl t="Manufacturing year">
                <input
                  type="number"
                  min={1990}
                  max={thisYear}
                  value={f.manufacturingYear ?? ""}
                  onChange={(e) => set("manufacturingYear", e.target.value)}
                  className={inp}
                />
              </Lbl>
              <Lbl t="Registration year">
                <input
                  type="number"
                  min={1990}
                  max={thisYear}
                  value={f.registrationYear ?? ""}
                  onChange={(e) => set("registrationYear", e.target.value)}
                  className={inp}
                />
              </Lbl>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <Lbl t="Registration number">
              <input
                value={f.registrationNumber ?? ""}
                onChange={(e) =>
                  set("registrationNumber", e.target.value.toUpperCase())
                }
                placeholder="HR05AB1234"
                maxLength={14}
                className={inp}
              />
            </Lbl>
            <div className="grid gap-4 sm:grid-cols-2">
              <Lbl t="Kilometres driven">
                <input
                  type="number"
                  min={0}
                  value={f.kmDriven ?? ""}
                  onChange={(e) => set("kmDriven", e.target.value)}
                  className={inp}
                />
              </Lbl>
              <Lbl t="Ownership">
                <select
                  value={f.ownershipCount ?? ""}
                  onChange={(e) => set("ownershipCount", e.target.value)}
                  className={inp}
                >
                  <option value="">Select</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n === 1
                        ? "1st owner"
                        : `${n}th owner`
                            .replace("2th", "2nd")
                            .replace("3th", "3rd")}
                    </option>
                  ))}
                </select>
              </Lbl>
            </div>
            <Lbl t="Colour">
              <select
                value={f.colour ?? ""}
                onChange={(e) => set("colour", e.target.value)}
                className={inp}
              >
                <option value="">Select colour</option>
                {COLOURS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name[0].toUpperCase() + c.name.slice(1)}
                  </option>
                ))}
              </select>
            </Lbl>
            <div className="grid gap-4 sm:grid-cols-2">
              <Lbl t="Insurance type">
                <select
                  value={f.insuranceType ?? ""}
                  onChange={(e) => set("insuranceType", e.target.value)}
                  className={inp}
                >
                  <option value="">Select</option>
                  {INSURANCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </Lbl>
              {f.insuranceType && f.insuranceType !== "none" && (
                <Lbl t="Insurance valid until">
                  <input
                    type="date"
                    value={f.insuranceValidUntil ?? ""}
                    onChange={(e) => set("insuranceValidUntil", e.target.value)}
                    className={inp}
                  />
                </Lbl>
              )}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <Lbl t="Expected selling price (₹)">
              <input
                type="number"
                min={20000}
                value={f.expectedPrice ?? ""}
                onChange={(e) => set("expectedPrice", e.target.value)}
                className={inp}
              />
            </Lbl>
            <Lbl t="Car location (city)">
              <Sel k="city" opts={CITIES.map((c) => c.name)} ph="Select city" />
            </Lbl>
            <Lbl t="Preferred Carix24 hub (optional)">
              <select
                value={f.hubId ?? ""}
                onChange={(e) => set("hubId", e.target.value)}
                className={inp}
              >
                <option value="">No preference</option>
                {hubs
                  .filter((h) => !f.city || h.city === f.city)
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
              </select>
            </Lbl>
            <Lbl t="Description">
              <textarea
                rows={4}
                maxLength={2000}
                value={f.description ?? ""}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Service history, recent work, condition…"
                className={inp}
              />
            </Lbl>
            <Lbl t="Features (one per line)">
              <textarea
                rows={3}
                value={f.features ?? ""}
                onChange={(e) => set("features", e.target.value)}
                placeholder={"Sunroof\nRear camera"}
                className={inp}
              />
            </Lbl>
          </>
        )}
        {step === 3 && (
          <>
            <p className="text-sm text-slate-600">
              For a 360° view, add 8 to 36 photos taken walking around the car;
              they are shown in the order you upload them. Add clear daylight
              photos. Front, rear, both sides, interior and dashboard are
              required (JPG, PNG or WebP, up to 8 MB).
            </p>
            <ul className="grid gap-4 sm:grid-cols-2">
              {PHOTO_CATEGORIES.map((c) => {
                const mine = photos.filter((p) => p.category === c);
                return (
                  <li key={c} className="rounded-xl border p-3">
                    <div className="mb-2 flex justify-between text-sm font-medium">
                      <span>
                        {PHOTO_LABELS[c]}
                        {(REQUIRED_PHOTOS as readonly string[]).includes(c) && (
                          <span className="text-red-600"> *</span>
                        )}
                      </span>
                      {mine.length > 0 && !MULTI_PHOTO_LIMITS[c] && (
                        <span className="text-brand-dark">✓</span>
                      )}
                      {MULTI_PHOTO_LIMITS[c] && (
                        <span className="text-xs text-slate-500">
                          {mine.length}/{MULTI_PHOTO_LIMITS[c]}
                        </span>
                      )}
                    </div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      {mine.map((p) => (
                        <div key={p.publicId} className="relative">
                          <img
                            src={p.url}
                            alt={`${PHOTO_LABELS[c]} photo`}
                            className="h-16 w-24 rounded object-cover"
                          />
                          <button
                            onClick={() => removePhoto(p.publicId)}
                            aria-label="Remove photo"
                            className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-xs text-white"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple={!!MULTI_PHOTO_LIMITS[c]}
                      disabled={busy}
                      onChange={(e) => {
                        uploadMany(c, e.target.files);
                        e.target.value = "";
                      }}
                      className="w-full text-sm"
                      aria-label={`Upload ${PHOTO_LABELS[c]} photo`}
                    />
                  </li>
                );
              })}
            </ul>
            {busy && <p className="text-sm text-slate-500">Uploading…</p>}
          </>
        )}
        {step === 4 && (
          <>
            <p className="text-sm text-slate-600">
              Documents are stored privately and only our review team can open
              them (PDF, JPG or PNG, up to 4 MB).
            </p>
            <ul className="space-y-3">
              {DOC_KINDS.map((k) => (
                <li key={k} className="rounded-xl border p-3">
                  <div className="mb-1 flex justify-between text-sm font-medium">
                    <span>
                      {DOC_LABELS[k]}
                      {(REQUIRED_DOCS as readonly string[]).includes(k) && (
                        <span className="text-red-600"> *</span>
                      )}
                    </span>
                    {docs.some((d) => d.kind === k) && (
                      <span className="text-brand-dark">✓ uploaded</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    disabled={busy}
                    onChange={(e) => {
                      uploadDoc(k, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                    className="w-full text-sm"
                    aria-label={`Upload ${DOC_LABELS[k]}`}
                  />
                </li>
              ))}
            </ul>
            {busy && <p className="text-sm text-slate-500">Uploading…</p>}
          </>
        )}
        {step === 5 && (
          <>
            <h2 className="text-lg font-bold">Review and submit</h2>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              {(
                [
                  ["Brand", brands.find((b) => b.id === f.brandId)?.name],
                  ["Model", models.find((m) => m.id === f.modelId)?.name],
                  ["Variant", variants.find((v) => v.id === f.variantId)?.name],
                  ["Year", f.manufacturingYear],
                  ["Registration", f.registrationNumber],
                  ["Kilometres", f.kmDriven],
                  ["Colour", f.colour],
                  ["Insurance", f.insuranceType],
                  [
                    "Expected price",
                    f.expectedPrice &&
                      `₹${Number(f.expectedPrice).toLocaleString("en-IN")}`,
                  ],
                  ["City", f.city],
                ] as [string, string | undefined][]
              ).map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"
                >
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium">{v || "—"}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm">
              Photos: <b>{photos.length}</b>
              {missingPhotos.length > 0 && (
                <span className="text-red-600">
                  {" "}
                  · missing {missingPhotos.join(", ")}
                </span>
              )}{" "}
              · Documents: <b>{docs.length}</b>
              {missingDocs.length > 0 && (
                <span className="text-red-600"> · missing RC</span>
              )}
            </p>
            <p className="text-xs text-slate-500">
              Our team will review your listing. You will see its status on your
              dashboard.
            </p>
          </>
        )}
        <div className="flex justify-between pt-2">
          <button
            onClick={() => {
              setErr("");
              setStep(step - 1);
            }}
            disabled={step === 0 || busy}
            className="rounded-lg border px-5 py-2 disabled:opacity-40"
          >
            Back
          </button>
          {step < 5 ? (
            <button
              onClick={
                step >= 3
                  ? () => {
                      setErr("");
                      setStep(step + 1);
                    }
                  : next
              }
              disabled={busy}
              className="rounded-lg bg-brand px-6 py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {busy ? "Saving…" : step >= 3 ? "Continue" : "Save & continue"}
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={
                busy || missingPhotos.length > 0 || missingDocs.length > 0
              }
              className="rounded-lg bg-brand px-6 py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {busy ? "Submitting…" : "Submit for approval"}
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">
        Your progress is saved as a draft when you continue. You can come back
        from your dashboard.
      </p>
    </div>
  );
}
