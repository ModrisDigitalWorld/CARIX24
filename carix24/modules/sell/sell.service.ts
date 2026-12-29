// import "server-only";
// import { randomBytes, randomUUID } from "node:crypto";
// import { and, desc, eq, isNull } from "drizzle-orm";
// import { db } from "@/lib/db";
// import { HttpError } from "@/lib/api";
// import { rateLimit } from "@/lib/ratelimit";
// import { destroyImage, verifyUploaded } from "@/lib/cloudinary";
// import { isValidPublicId } from "@/lib/cloudinary-sign";
// import { vehicleSlug } from "@/lib/slug";
// import { staffWith, withNotes } from "@/modules/notifications/notifications.service";
// import { PHOTO_CATEGORIES, REQUIRED_DOCS, REQUIRED_PHOTOS, MULTI_PHOTO_LIMITS, DOC_KINDS, PHOTO_LABELS, DOC_LABELS } from "@/config/sell";
// import { auditLogs, brands, carModels, carVariants, dealers, hubs, users, vehicleDocuments, vehicleDrafts, vehicleFeatures, vehicleImages, vehicles, vehicleStatusHistory } from "@/db/schema";
// import { draftPatch, friendlyErrors, rtoFromRegistration, submitSchema, type DraftDoc, type DraftPhoto } from "./sell.validation";

// /** Listings in these states can be edited and resubmitted for review. Live (published) or sold ones cannot: withdraw first. */
// export const EDITABLE = ["pending", "under_review", "correction_requested", "rejected", "inactive"] as const;
// type Data = Record<string, unknown> & { photos?: DraftPhoto[]; documents?: DraftDoc[]; editing?: boolean; removedPublicIds?: string[] };

// async function owned(userId: string, draftId: string) {
//   const [d] = await db.select().from(vehicleDrafts).where(and(eq(vehicleDrafts.id, draftId), eq(vehicleDrafts.userId, userId)));
//   if (!d) throw new HttpError(404, "Draft not found");
//   return { ...d, data: d.data as Data };
// }
// const save = (id: string, data: Data) => db.update(vehicleDrafts).set({ data, updatedAt: new Date() }).where(eq(vehicleDrafts.id, id));
// const drop = (publicId: string) => destroyImage(publicId).catch(() => {});

// export async function createDraft(userId: string) {
//   await rateLimit(`draft:${userId}`, 30, 86400, "Too many drafts started today");
//   const [d] = await db.insert(vehicleDrafts).values({ userId, vehicleId: randomUUID(), data: { photos: [], documents: [] } }).returning();
//   return d;
// }
// export const getDraft = (userId: string, draftId: string) => owned(userId, draftId);
// export const listDrafts = (userId: string) => db.select({ id: vehicleDrafts.id, data: vehicleDrafts.data, updatedAt: vehicleDrafts.updatedAt }).from(vehicleDrafts).where(eq(vehicleDrafts.userId, userId)).orderBy(desc(vehicleDrafts.updatedAt));
// export async function deleteDraft(userId: string, draftId: string) {
//   const d = await owned(userId, draftId);
//   for (const p of d.data.photos ?? []) if (!d.data.editing || p.fresh) void drop(p.publicId); // an edit draft never destroys the live listing's own photos
//   await db.delete(vehicleDrafts).where(eq(vehicleDrafts.id, draftId));
// }
// export async function saveDraft(userId: string, draftId: string, patch: unknown) {
//   const p = draftPatch.parse(patch), d = await owned(userId, draftId);
//   const data = { ...d.data, ...p }; await save(draftId, data); return data;
// }

// export async function addPhoto(userId: string, draftId: string, category: string, publicId: string) {
//   if (!(PHOTO_CATEGORIES as readonly string[]).includes(category)) throw new HttpError(400, "Unknown photo type");
//   const d = await owned(userId, draftId);
//   if (!isValidPublicId(d.vehicleId, category, publicId)) throw new HttpError(400, "Invalid photo reference");
//   await rateLimit(`photo:${userId}`, 300, 3600);
//   const { url } = await verifyUploaded(publicId);
//   let photos = [...(d.data.photos ?? [])], removed = [...(d.data.removedPublicIds ?? [])];
//   if (photos.some((p) => p.publicId === publicId)) return photos;
//   const cap = MULTI_PHOTO_LIMITS[category];
//   if (cap) { if (photos.filter((p) => p.category === category).length >= cap) throw new HttpError(400, `You can add up to ${cap} ${category === "spin" ? "360° frames" : "extra photos"}`); }
//   else for (const old of photos.filter((p) => p.category === category)) { if (d.data.editing && !old.fresh) removed.push(old.publicId); else void drop(old.publicId); photos = photos.filter((p) => p.publicId !== old.publicId); }
//   photos.push({ category, publicId, url, ...(d.data.editing && { fresh: true }) }); await save(draftId, { ...d.data, photos, removedPublicIds: removed }); return photos;
// }
// export async function removePhoto(userId: string, draftId: string, publicId: string) {
//   const d = await owned(userId, draftId), old = (d.data.photos ?? []).find((p) => p.publicId === publicId), photos = (d.data.photos ?? []).filter((p) => p.publicId !== publicId), removed = [...(d.data.removedPublicIds ?? [])];
//   if (old) { if (d.data.editing && !old.fresh) removed.push(publicId); else void drop(publicId); }
//   await save(draftId, { ...d.data, photos, removedPublicIds: removed }); return photos;
// }
// export async function addDocument(userId: string, draftId: string, doc: DraftDoc) {
//   if (!(DOC_KINDS as readonly string[]).includes(doc.kind)) throw new HttpError(400, "Unknown document type");
//   const d = await owned(userId, draftId), documents = [...(d.data.documents ?? []).filter((x) => x.kind !== doc.kind), doc];
//   await save(draftId, { ...d.data, documents }); return documents;
// }

// /** Turns an existing, editable listing back into a draft (same vehicle id) so the owner can change it and resubmit. */
// export async function startEdit(userId: string, vehicleId: string) {
//   const [have] = await db.select().from(vehicleDrafts).where(and(eq(vehicleDrafts.vehicleId, vehicleId), eq(vehicleDrafts.userId, userId))); if (have) return have;
//   const [v] = await db.select({ v: vehicles, modelId: carVariants.modelId, brandId: carModels.brandId }).from(vehicles).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId))
//     .where(and(eq(vehicles.id, vehicleId), eq(vehicles.ownerUserId, userId), isNull(vehicles.deletedAt)));
//   if (!v) throw new HttpError(404, "Listing not found");
//   if (!(EDITABLE as readonly string[]).includes(v.v.status)) throw new HttpError(409, v.v.status === "published" ? "Withdraw this live listing first if you want to edit it" : "This listing can no longer be edited");
//   const [imgs, docs, feats] = await Promise.all([db.select().from(vehicleImages).where(eq(vehicleImages.vehicleId, vehicleId)), db.select().from(vehicleDocuments).where(eq(vehicleDocuments.vehicleId, vehicleId)), db.select().from(vehicleFeatures).where(eq(vehicleFeatures.vehicleId, vehicleId))]);
//   const x = v.v, data: Data = {
//     editing: true, removedPublicIds: [], brandId: v.brandId, modelId: v.modelId, variantId: x.variantId, manufacturingYear: x.manufacturingYear, registrationYear: x.registrationYear ?? undefined, registrationNumber: x.registrationNumber ?? undefined,
//     kmDriven: x.kmDriven, ownershipCount: x.ownershipCount, colour: x.colour ?? undefined, insuranceType: x.insuranceType ?? undefined, insuranceValidUntil: x.insuranceValidUntil?.toISOString().slice(0, 10), expectedPrice: Number(x.expectedPrice),
//     city: x.city, hubId: x.hubId ?? undefined, description: x.description ?? "", features: feats.map((f) => f.name),
//     photos: imgs.sort((a, b) => a.displayOrder - b.displayOrder).map((i) => ({ category: i.category, publicId: i.publicId, url: i.url })), documents: docs.map((d) => ({ kind: d.kind, path: d.storagePath, mime: d.mimeType, size: d.sizeBytes }))
//   };
//   const [d] = await db.insert(vehicleDrafts).values({ userId, vehicleId, data }).returning(); return d;
// }

// /** Validates everything and creates a Pending vehicle (or updates an edited one and sends it back to review) in one transaction. */
// export async function submitDraft(userId: string, draftId: string) {
//   await rateLimit(`submit:${userId}`, 20, 86400, "Too many submissions today");
//   const [acct] = await db.select({ verified: users.emailVerifiedAt }).from(users).where(eq(users.id, userId));
//   if (!acct?.verified) throw new HttpError(403, "Please confirm your email address before submitting a listing. We sent you a link; you can request another from your dashboard.");
//   const d = await owned(userId, draftId), input = submitSchema.parse(d.data, { errorMap: friendlyErrors as never });
//   const photos = d.data.photos ?? [], docs = d.data.documents ?? [];
//   const missingPhoto = REQUIRED_PHOTOS.find((c) => !photos.some((p) => p.category === c)); if (missingPhoto) throw new HttpError(422, `Add the ${PHOTO_LABELS[missingPhoto].toLowerCase()} photo`);
//   const missingDoc = REQUIRED_DOCS.find((k) => !docs.some((x) => x.kind === k)); if (missingDoc) throw new HttpError(422, `Upload the ${DOC_LABELS[missingDoc]}`);
//   const result = await withNotes(async (tx, push) => {
//     const [v] = await tx.select({ variantName: carVariants.name, modelId: carVariants.modelId, modelName: carModels.name, brandId: carModels.brandId, brandName: brands.name })
//       .from(carVariants).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).where(eq(carVariants.id, input.variantId));
//     if (!v || v.modelId !== input.modelId || v.brandId !== input.brandId) throw new HttpError(422, "The selected brand, model and variant do not match");
//     if (input.hubId) { const [h] = await tx.select({ id: hubs.id }).from(hubs).where(and(eq(hubs.id, input.hubId), eq(hubs.isActive, true))); if (!h) throw new HttpError(422, "Pick a valid hub"); }
//     const [existing] = await tx.select({ status: vehicles.status, owner: vehicles.ownerUserId, slug: vehicles.slug }).from(vehicles).where(eq(vehicles.id, d.vehicleId)).for("update");
//     if (existing && (existing.owner !== userId || !(EDITABLE as readonly string[]).includes(existing.status))) throw new HttpError(409, "This listing can no longer be edited");
//     const common = { variantId: input.variantId, manufacturingYear: input.manufacturingYear, registrationYear: input.registrationYear, registrationNumber: input.registrationNumber, rtoCode: rtoFromRegistration(input.registrationNumber), kmDriven: input.kmDriven, ownershipCount: input.ownershipCount, colour: input.colour,
//       insuranceType: input.insuranceType, insuranceValidUntil: input.insuranceValidUntil ? new Date(input.insuranceValidUntil) : null, city: input.city, hubId: input.hubId ?? null, description: input.description || null, expectedPrice: String(input.expectedPrice) };
//     let slug = existing?.slug ?? "";
//     if (existing) {
//       await tx.update(vehicles).set({ ...common, sellingPrice: null, status: "pending", updatedAt: new Date() }).where(eq(vehicles.id, d.vehicleId));
//       await tx.delete(vehicleImages).where(eq(vehicleImages.vehicleId, d.vehicleId)); await tx.delete(vehicleDocuments).where(eq(vehicleDocuments.vehicleId, d.vehicleId)); await tx.delete(vehicleFeatures).where(eq(vehicleFeatures.vehicleId, d.vehicleId));
//     } else {
//       const [dealer] = await tx.select({ id: dealers.id }).from(dealers).where(eq(dealers.userId, userId));
//       slug = vehicleSlug([input.manufacturingYear, v.brandName, v.modelName, v.variantName], randomBytes(3).toString("hex"));
//       await tx.insert(vehicles).values({ id: d.vehicleId, slug, ownerUserId: userId, dealerId: dealer?.id ?? null, ...common, status: "pending" });
//     }
//     const order = [...REQUIRED_PHOTOS, "engine", "tyres", "gallery", "spin"] as string[];
//     const sorted = [...photos].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
//     await tx.insert(vehicleImages).values(sorted.map((p, i) => ({ vehicleId: d.vehicleId, url: p.url, publicId: p.publicId, category: p.category, displayOrder: i, isPrimary: p.category === "front" })));
//     await tx.insert(vehicleDocuments).values(docs.map((x) => ({ vehicleId: d.vehicleId, kind: x.kind, storagePath: x.path, mimeType: x.mime, sizeBytes: x.size })));
//     if (input.features.length) await tx.insert(vehicleFeatures).values(input.features.map((name) => ({ vehicleId: d.vehicleId, category: "features", name })));
//     await tx.insert(vehicleStatusHistory).values({ vehicleId: d.vehicleId, fromStatus: existing?.status ?? null, toStatus: "pending", changedBy: userId, note: existing ? "Resubmitted after edits" : "Submitted for review" });
//     await tx.insert(auditLogs).values({ actorId: userId, action: existing ? "vehicle.resubmitted" : "vehicle.submitted", entity: "vehicle", entityId: d.vehicleId });
//     await tx.delete(vehicleDrafts).where(eq(vehicleDrafts.id, draftId));
//     for (const staffId of await staffWith(tx, "vehicles.approve")) push({ userId: staffId, title: existing ? "Listing updated for review" : "New listing to review", body: `${input.manufacturingYear} ${v.brandName} ${v.modelName} ${v.variantName} was ${existing ? "edited and resubmitted" : "submitted for approval"}.` });
//     return { id: d.vehicleId, slug };
//   });
//   const keep = new Set(photos.map((p) => p.publicId)); for (const id of d.data.removedPublicIds ?? []) if (!keep.has(id)) void drop(id);
//   return result;
// }




import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { destroyImage, verifyUploaded } from "@/lib/cloudinary";
import { isValidPublicId } from "@/lib/cloudinary-sign";
import { vehicleSlug } from "@/lib/slug";
import { staffWith, withNotes } from "@/modules/notifications/notifications.service";
import {
  PHOTO_CATEGORIES,
  REQUIRED_DOCS,
  REQUIRED_PHOTOS,
  MULTI_PHOTO_LIMITS,
  DOC_KINDS,
  PHOTO_LABELS,
  DOC_LABELS,
} from "@/config/sell";
import {
  auditLogs,
  brands,
  carModels,
  carVariants,
  dealers,
  hubs,
  users,
  vehicleDocuments,
  vehicleDrafts,
  vehicleFeatures,
  vehicleImages,
  vehicles,
  vehicleStatusHistory,
} from "@/db/schema";
import {
  draftPatch,
  rtoFromRegistration,
  submitSchema,
  type DraftDoc,
  type DraftPhoto,
} from "./sell.validation";

/** Listings in these states can be edited and resubmitted for review. Live (published) or sold ones cannot: withdraw first. */
export const EDITABLE = ["pending", "under_review", "correction_requested", "rejected", "inactive"] as const;
type Data = Record<string, unknown> & {
  photos?: DraftPhoto[];
  documents?: DraftDoc[];
  editing?: boolean;
  removedPublicIds?: string[];
};

async function owned(userId: string, draftId: string) {
  const [d] = await db
    .select()
    .from(vehicleDrafts)
    .where(and(eq(vehicleDrafts.id, draftId), eq(vehicleDrafts.userId, userId)));
  if (!d) throw new HttpError(404, "Draft not found");
  return { ...d, data: d.data as Data };
}

const save = (id: string, data: Data) =>
  db.update(vehicleDrafts).set({ data, updatedAt: new Date() }).where(eq(vehicleDrafts.id, id));
const drop = (publicId: string) => destroyImage(publicId).catch(() => {});

export async function createDraft(userId: string) {
  await rateLimit(`draft:${userId}`, 30, 86400, "Too many drafts started today");
  const [d] = await db
    .insert(vehicleDrafts)
    .values({ userId, vehicleId: randomUUID(), data: { photos: [], documents: [] } })
    .returning();
  return d;
}

export const getDraft = (userId: string, draftId: string) => owned(userId, draftId);

export const listDrafts = (userId: string) =>
  db
    .select({ id: vehicleDrafts.id, data: vehicleDrafts.data, updatedAt: vehicleDrafts.updatedAt })
    .from(vehicleDrafts)
    .where(eq(vehicleDrafts.userId, userId))
    .orderBy(desc(vehicleDrafts.updatedAt));

export async function deleteDraft(userId: string, draftId: string) {
  const d = await owned(userId, draftId);
  for (const p of d.data.photos ?? []) {
    if (!d.data.editing || p.fresh) void drop(p.publicId); // an edit draft never destroys the live listing's own photos
  }
  await db.delete(vehicleDrafts).where(eq(vehicleDrafts.id, draftId));
}

export async function saveDraft(userId: string, draftId: string, patch: unknown) {
  const p = draftPatch.parse(patch),
    d = await owned(userId, draftId);
  const data = { ...d.data, ...p };
  await save(draftId, data);
  return data;
}

export async function addPhoto(userId: string, draftId: string, category: string, publicId: string) {
  if (!(PHOTO_CATEGORIES as readonly string[]).includes(category)) {
    throw new HttpError(400, "Unknown photo type");
  }
  const d = await owned(userId, draftId);
  if (!isValidPublicId(d.vehicleId, category, publicId)) {
    throw new HttpError(400, "Invalid photo reference");
  }
  await rateLimit(`photo:${userId}`, 300, 3600);
  const { url } = await verifyUploaded(publicId);
  let photos = [...(d.data.photos ?? [])],
    removed = [...(d.data.removedPublicIds ?? [])];
  if (photos.some((p) => p.publicId === publicId)) return photos;
  const cap = MULTI_PHOTO_LIMITS[category];
  if (cap) {
    if (photos.filter((p) => p.category === category).length >= cap) {
      throw new HttpError(
        400,
        `You can add up to ${cap} ${category === "spin" ? "360° frames" : "extra photos"}`
      );
    }
  } else {
    for (const old of photos.filter((p) => p.category === category)) {
      if (d.data.editing && !old.fresh) removed.push(old.publicId);
      else void drop(old.publicId);
      photos = photos.filter((p) => p.publicId !== old.publicId);
    }
  }
  photos.push({ category, publicId, url, ...(d.data.editing && { fresh: true }) });
  await save(draftId, { ...d.data, photos, removedPublicIds: removed });
  return photos;
}

export async function removePhoto(userId: string, draftId: string, publicId: string) {
  const d = await owned(userId, draftId),
    old = (d.data.photos ?? []).find((p) => p.publicId === publicId),
    photos = (d.data.photos ?? []).filter((p) => p.publicId !== publicId),
    removed = [...(d.data.removedPublicIds ?? [])];
  if (old) {
    if (d.data.editing && !old.fresh) removed.push(publicId);
    else void drop(publicId);
  }
  await save(draftId, { ...d.data, photos, removedPublicIds: removed });
  return photos;
}

export async function addDocument(userId: string, draftId: string, doc: DraftDoc) {
  if (!(DOC_KINDS as readonly string[]).includes(doc.kind)) {
    throw new HttpError(400, "Unknown document type");
  }
  const d = await owned(userId, draftId),
    documents = [...(d.data.documents ?? []).filter((x) => x.kind !== doc.kind), doc];
  await save(draftId, { ...d.data, documents });
  return documents;
}

/** Turns an existing, editable listing back into a draft (same vehicle id) so the owner can change it and resubmit. */
export async function startEdit(userId: string, vehicleId: string) {
  const [have] = await db
    .select()
    .from(vehicleDrafts)
    .where(and(eq(vehicleDrafts.vehicleId, vehicleId), eq(vehicleDrafts.userId, userId)));
  if (have) return have;
  const [v] = await db
    .select({ v: vehicles, modelId: carVariants.modelId, brandId: carModels.brandId })
    .from(vehicles)
    .innerJoin(carVariants, eq(carVariants.id, vehicles.variantId))
    .innerJoin(carModels, eq(carModels.id, carVariants.modelId))
    .where(and(eq(vehicles.id, vehicleId), eq(vehicles.ownerUserId, userId), isNull(vehicles.deletedAt)));
  if (!v) throw new HttpError(404, "Listing not found");
  if (!(EDITABLE as readonly string[]).includes(v.v.status)) {
    throw new HttpError(
      409,
      v.v.status === "published"
        ? "Withdraw this live listing first if you want to edit it"
        : "This listing can no longer be edited"
    );
  }
  const [imgs, docs, feats] = await Promise.all([
    db.select().from(vehicleImages).where(eq(vehicleImages.vehicleId, vehicleId)),
    db.select().from(vehicleDocuments).where(eq(vehicleDocuments.vehicleId, vehicleId)),
    db.select().from(vehicleFeatures).where(eq(vehicleFeatures.vehicleId, vehicleId)),
  ]);
  const x = v.v,
    data: Data = {
      editing: true,
      removedPublicIds: [],
      brandId: v.brandId,
      modelId: v.modelId,
      variantId: x.variantId,
      manufacturingYear: x.manufacturingYear,
      registrationYear: x.registrationYear ?? undefined,
      registrationNumber: x.registrationNumber ?? undefined,
      kmDriven: x.kmDriven,
      ownershipCount: x.ownershipCount,
      colour: x.colour ?? undefined,
      insuranceType: x.insuranceType ?? undefined,
      insuranceValidUntil: x.insuranceValidUntil?.toISOString().slice(0, 10),
      expectedPrice: Number(x.expectedPrice),
      city: x.city,
      hubId: x.hubId ?? undefined,
      description: x.description ?? "",
      features: feats.map((f) => f.name),
      photos: imgs
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((i) => ({ category: i.category, publicId: i.publicId, url: i.url })),
      documents: docs.map((d) => ({
        kind: d.kind,
        path: d.storagePath,
        mime: d.mimeType,
        size: d.sizeBytes,
      })),
    };
  const [d] = await db.insert(vehicleDrafts).values({ userId, vehicleId, data }).returning();
  return d;
}

/** Validates everything and creates a Pending vehicle (or updates an edited one and sends it back to review) in one transaction. */
export async function submitDraft(userId: string, draftId: string) {
  await rateLimit(`submit:${userId}`, 20, 86400, "Too many submissions today");
  const [acct] = await db
    .select({ verified: users.emailVerifiedAt })
    .from(users)
    .where(eq(users.id, userId));
  if (!acct?.verified) {
    throw new HttpError(
      403,
      "Please confirm your email address before submitting a listing. We sent you a link; you can request another from your dashboard."
    );
  }
  const d = await owned(userId, draftId),
    input = submitSchema.parse(d.data);
  const photos = d.data.photos ?? [],
    docs = d.data.documents ?? [];
  const missingPhoto = REQUIRED_PHOTOS.find((c) => !photos.some((p) => p.category === c));
  if (missingPhoto) throw new HttpError(422, `Add the ${PHOTO_LABELS[missingPhoto].toLowerCase()} photo`);
  const missingDoc = REQUIRED_DOCS.find((k) => !docs.some((x) => x.kind === k));
  if (missingDoc) throw new HttpError(422, `Upload the ${DOC_LABELS[missingDoc]}`);

  const result = await withNotes(async (tx, push) => {
    const [v] = await tx
      .select({
        variantName: carVariants.name,
        modelId: carVariants.modelId,
        modelName: carModels.name,
        brandId: carModels.brandId,
        brandName: brands.name,
      })
      .from(carVariants)
      .innerJoin(carModels, eq(carModels.id, carVariants.modelId))
      .innerJoin(brands, eq(brands.id, carModels.brandId))
      .where(eq(carVariants.id, input.variantId));
    if (!v || v.modelId !== input.modelId || v.brandId !== input.brandId) {
      throw new HttpError(422, "The selected brand, model and variant do not match");
    }
    if (input.hubId) {
      const [h] = await tx
        .select({ id: hubs.id })
        .from(hubs)
        .where(and(eq(hubs.id, input.hubId), eq(hubs.isActive, true)));
      if (!h) throw new HttpError(422, "Pick a valid hub");
    }
    const [existing] = await tx
      .select({ status: vehicles.status, owner: vehicles.ownerUserId, slug: vehicles.slug })
      .from(vehicles)
      .where(eq(vehicles.id, d.vehicleId))
      .for("update");
    if (existing && (existing.owner !== userId || !(EDITABLE as readonly string[]).includes(existing.status))) {
      throw new HttpError(409, "This listing can no longer be edited");
    }
    const common = {
      variantId: input.variantId,
      manufacturingYear: input.manufacturingYear,
      registrationYear: input.registrationYear,
      registrationNumber: input.registrationNumber,
      rtoCode: rtoFromRegistration(input.registrationNumber),
      kmDriven: input.kmDriven,
      ownershipCount: input.ownershipCount,
      colour: input.colour,
      insuranceType: input.insuranceType,
      insuranceValidUntil: input.insuranceValidUntil ? new Date(input.insuranceValidUntil) : null,
      city: input.city,
      hubId: input.hubId ?? null,
      description: input.description || null,
      expectedPrice: String(input.expectedPrice),
    };
    let slug = existing?.slug ?? "";
    if (existing) {
      await tx
        .update(vehicles)
        .set({ ...common, sellingPrice: null, status: "pending", updatedAt: new Date() })
        .where(eq(vehicles.id, d.vehicleId));
      await tx.delete(vehicleImages).where(eq(vehicleImages.vehicleId, d.vehicleId));
      await tx.delete(vehicleDocuments).where(eq(vehicleDocuments.vehicleId, d.vehicleId));
      await tx.delete(vehicleFeatures).where(eq(vehicleFeatures.vehicleId, d.vehicleId));
    } else {
      const [dealer] = await tx.select({ id: dealers.id }).from(dealers).where(eq(dealers.userId, userId));
      slug = vehicleSlug(
        [input.manufacturingYear, v.brandName, v.modelName, v.variantName],
        randomBytes(3).toString("hex")
      );
      await tx.insert(vehicles).values({
        id: d.vehicleId,
        slug,
        ownerUserId: userId,
        dealerId: dealer?.id ?? null,
        ...common,
        status: "pending",
      });
    }
    const order = [...REQUIRED_PHOTOS, "engine", "tyres", "gallery", "spin"] as string[];
    const sorted = [...photos].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
    await tx.insert(vehicleImages).values(
      sorted.map((p, i) => ({
        vehicleId: d.vehicleId,
        url: p.url,
        publicId: p.publicId,
        category: p.category,
        displayOrder: i,
        isPrimary: p.category === "front",
      }))
    );
    await tx.insert(vehicleDocuments).values(
      docs.map((x) => ({
        vehicleId: d.vehicleId,
        kind: x.kind,
        storagePath: x.path,
        mimeType: x.mime,
        sizeBytes: x.size,
      }))
    );
    if (input.features.length) {
      await tx
        .insert(vehicleFeatures)
        .values(input.features.map((name) => ({ vehicleId: d.vehicleId, category: "features", name })));
    }
    await tx.insert(vehicleStatusHistory).values({
      vehicleId: d.vehicleId,
      fromStatus: existing?.status ?? null,
      toStatus: "pending",
      changedBy: userId,
      note: existing ? "Resubmitted after edits" : "Submitted for review",
    });
    await tx.insert(auditLogs).values({
      actorId: userId,
      action: existing ? "vehicle.resubmitted" : "vehicle.submitted",
      entity: "vehicle",
      entityId: d.vehicleId,
    });
    await tx.delete(vehicleDrafts).where(eq(vehicleDrafts.id, draftId));
    for (const staffId of await staffWith(tx, "vehicles.approve")) {
      push({
        userId: staffId,
        title: existing ? "Listing updated for review" : "New listing to review",
        body: `${input.manufacturingYear} ${v.brandName} ${v.modelName} ${v.variantName} was ${existing ? "edited and resubmitted" : "submitted for approval"}.`,
      });
    }
    return { id: d.vehicleId, slug };
  });

  const keep = new Set(photos.map((p) => p.publicId));
  for (const id of d.data.removedPublicIds ?? []) {
    if (!keep.has(id)) void drop(id);
  }
  return result;
}