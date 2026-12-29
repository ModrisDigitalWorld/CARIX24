import { pgTable, pgEnum, jsonb, uuid, text, integer, boolean, numeric, timestamp, uniqueIndex, index, primaryKey } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const ts = (n: string) => timestamp(n, { withTimezone: true }).notNull().defaultNow();

export const vehicleStatus = pgEnum("vehicle_status", ["draft", "pending", "under_review", "correction_requested", "approved", "rejected", "published", "sold", "inactive"]);
export const bookingStatus = pgEnum("booking_status", ["requested", "confirmed", "rescheduled", "cancelled", "completed"]);
export const purchaseStatus = pgEnum("purchase_status", ["new", "assigned", "in_progress", "completed", "cancelled"]);
export const vehicleBadge = pgEnum("vehicle_badge", ["certified", "certified_plus", "budget"]);
export const verificationStatus = pgEnum("verification_status", ["pending", "verified", "rejected"]);
export const accountStatus = pgEnum("account_status", ["active", "suspended", "unverified"]);

// ---- Auth, roles, permissions ----
export const users = pgTable("users", {
  id: id(), email: text("email").notNull(), passwordHash: text("password_hash"), name: text("name").notNull(), phone: text("phone"),
  status: accountStatus("status").notNull().default("unverified"), isVerified: boolean("is_verified").notNull().default(false),
  googleSub: text("google_sub"), emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }), passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }),
  failedLogins: integer("failed_logins").notNull().default(0), lockedUntil: timestamp("locked_until", { withTimezone: true }),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"), deletedAt: timestamp("deleted_at", { withTimezone: true })
}, (t) => [uniqueIndex("users_email_uq").on(t.email), uniqueIndex("users_phone_uq").on(t.phone), uniqueIndex("users_google_sub_uq").on(t.googleSub)]);

export const roles = pgTable("roles", { id: id(), name: text("name").notNull(), description: text("description"), createdAt: ts("created_at") }, (t) => [uniqueIndex("roles_name_uq").on(t.name)]);
export const permissions = pgTable("permissions", { id: id(), key: text("key").notNull() }, (t) => [uniqueIndex("permissions_key_uq").on(t.key)]);
export const rolePermissions = pgTable("role_permissions", {
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  permissionId: uuid("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" })
}, (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })]);
export const userRoles = pgTable("user_roles", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" })
}, (t) => [primaryKey({ columns: [t.userId, t.roleId] }), index("user_roles_role_idx").on(t.roleId)]);

// ---- Catalog ----
export const brands = pgTable("brands", { id: id(), name: text("name").notNull(), slug: text("slug").notNull(), isActive: boolean("is_active").notNull().default(true), createdAt: ts("created_at") }, (t) => [uniqueIndex("brands_slug_uq").on(t.slug)]);
export const carModels = pgTable("car_models", {
  id: id(), brandId: uuid("brand_id").notNull().references(() => brands.id), name: text("name").notNull(), slug: text("slug").notNull(), bodyType: text("body_type").notNull()
}, (t) => [uniqueIndex("models_brand_slug_uq").on(t.brandId, t.slug)]);
export const carVariants = pgTable("car_variants", {
  id: id(), modelId: uuid("model_id").notNull().references(() => carModels.id), name: text("name").notNull(),
  fuelType: text("fuel_type").notNull(), transmission: text("transmission").notNull(), engineCc: integer("engine_cc"), seats: integer("seats")
}, (t) => [index("variants_model_idx").on(t.modelId)]);

// ---- Hubs (physical Carix24 locations shown on cards: "HUB • City Emporium Mall, Chandigarh") ----
export const hubs = pgTable("hubs", {
  id: id(), name: text("name").notNull(), city: text("city").notNull(), address: text("address"),
  lat: numeric("lat", { precision: 9, scale: 6 }), lng: numeric("lng", { precision: 9, scale: 6 }), isActive: boolean("is_active").notNull().default(true), createdAt: ts("created_at")
}, (t) => [index("hubs_city_idx").on(t.city)]);

// ---- Vehicles ----
export const vehicles = pgTable("vehicles", {
  id: id(), slug: text("slug").notNull(), ownerUserId: uuid("owner_user_id").notNull().references(() => users.id),
  dealerId: uuid("dealer_id"), variantId: uuid("variant_id").notNull().references(() => carVariants.id),
  manufacturingYear: integer("manufacturing_year").notNull(), registrationYear: integer("registration_year"),
  registrationNumber: text("registration_number"), rtoCode: text("rto_code"), kmDriven: integer("km_driven").notNull(),
  ownershipCount: integer("ownership_count").notNull().default(1), colour: text("colour"),
  insuranceType: text("insurance_type"), insuranceValidUntil: timestamp("insurance_valid_until", { withTimezone: true }),
  city: text("city").notNull(), hubId: uuid("hub_id").references(() => hubs.id), badge: vehicleBadge("badge"), highlight: text("highlight"),
  description: text("description"),
  expectedPrice: numeric("expected_price", { precision: 12, scale: 2 }).notNull(), sellingPrice: numeric("selling_price", { precision: 12, scale: 2 }),
  status: vehicleStatus("status").notNull().default("draft"), isFeatured: boolean("is_featured").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0), publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"), deletedAt: timestamp("deleted_at", { withTimezone: true })
}, (t) => [
  uniqueIndex("vehicles_slug_uq").on(t.slug),
  index("vehicles_status_price_idx").on(t.status, t.sellingPrice),
  index("vehicles_status_city_pub_idx").on(t.status, t.city, t.publishedAt),
  index("vehicles_owner_idx").on(t.ownerUserId), index("vehicles_variant_idx").on(t.variantId)
]);
export const vehicleImages = pgTable("vehicle_images", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
  url: text("url").notNull(), publicId: text("public_id").notNull(), category: text("category").notNull(),
  displayOrder: integer("display_order").notNull().default(0), isPrimary: boolean("is_primary").notNull().default(false)
}, (t) => [index("vehicle_images_vehicle_idx").on(t.vehicleId, t.displayOrder)]);
export const vehicleFeatures = pgTable("vehicle_features", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
  category: text("category").notNull(), name: text("name").notNull(), isTop: boolean("is_top").notNull().default(false)
}, (t) => [index("vehicle_features_vehicle_idx").on(t.vehicleId), index("vehicle_features_name_idx").on(t.name)]);
export const vehicleStatusHistory = pgTable("vehicle_status_history", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
  fromStatus: vehicleStatus("from_status"), toStatus: vehicleStatus("to_status").notNull(),
  changedBy: uuid("changed_by").references(() => users.id), note: text("note"), createdAt: ts("created_at")
}, (t) => [index("vsh_vehicle_idx").on(t.vehicleId)]);

// ---- Bookings & purchase requests ----
export const bookings = pgTable("bookings", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id), buyerId: uuid("buyer_id").notNull().references(() => users.id),
  preferredAt: timestamp("preferred_at", { withTimezone: true }).notNull(), status: bookingStatus("status").notNull().default("requested"),
  createdAt: ts("created_at"), updatedAt: ts("updated_at")
}, (t) => [index("bookings_buyer_idx").on(t.buyerId), index("bookings_status_idx").on(t.status),
  uniqueIndex("bookings_open_uq").on(t.buyerId, t.vehicleId).where(sql`status in ('requested','confirmed','rescheduled')`)]);
export const purchaseRequests = pgTable("purchase_requests", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id), buyerId: uuid("buyer_id").notNull().references(() => users.id),
  offeredPrice: numeric("offered_price", { precision: 12, scale: 2 }), note: text("note"), assignedTo: uuid("assigned_to").references(() => users.id),
  status: purchaseStatus("status").notNull().default("new"), createdAt: ts("created_at"), updatedAt: ts("updated_at")
}, (t) => [index("pr_buyer_idx").on(t.buyerId), index("pr_status_idx").on(t.status),
  uniqueIndex("pr_open_uq").on(t.buyerId, t.vehicleId).where(sql`status in ('new','assigned','in_progress')`)]);

// ---- Audit ----
export const auditLogs = pgTable("audit_logs", {
  id: id(), actorId: uuid("actor_id").references(() => users.id), action: text("action").notNull(), entity: text("entity").notNull(),
  entityId: uuid("entity_id"), metadata: text("metadata"), ip: text("ip"), createdAt: ts("created_at")
}, (t) => [index("audit_entity_idx").on(t.entity, t.entityId), index("audit_created_idx").on(t.createdAt)]);

// ---- Seller / dealer profiles (verification documents come in a later phase) ----
export const sellers = pgTable("sellers", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id), city: text("city"), status: verificationStatus("status").notNull().default("pending"), createdAt: ts("created_at")
}, (t) => [uniqueIndex("sellers_user_uq").on(t.userId)]);
export const dealers = pgTable("dealers", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id), businessName: text("business_name").notNull(), gstNumber: text("gst_number"), city: text("city"),
  status: verificationStatus("status").notNull().default("pending"), createdAt: ts("created_at")
}, (t) => [uniqueIndex("dealers_user_uq").on(t.userId)]);

// ---- OTP + rate limiting ----
export const otpCodes = pgTable("otp_codes", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), attempts: integer("attempts").notNull().default(0), consumedAt: timestamp("consumed_at", { withTimezone: true }), createdAt: ts("created_at")
}, (t) => [index("otp_user_idx").on(t.userId, t.createdAt)]);
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(), count: integer("count").notNull().default(0), windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow()
});

// ---- Buyer features ----
export const favorites = pgTable("favorites", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }), createdAt: ts("created_at")
}, (t) => [uniqueIndex("favorites_user_vehicle_uq").on(t.userId, t.vehicleId)]);
export const bookingStatusHistory = pgTable("booking_status_history", {
  id: id(), bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }), fromStatus: bookingStatus("from_status"), toStatus: bookingStatus("to_status").notNull(),
  changedBy: uuid("changed_by").references(() => users.id), note: text("note"), createdAt: ts("created_at")
}, (t) => [index("bsh_booking_idx").on(t.bookingId)]);
export const purchaseRequestHistory = pgTable("purchase_request_history", {
  id: id(), requestId: uuid("request_id").notNull().references(() => purchaseRequests.id, { onDelete: "cascade" }), fromStatus: purchaseStatus("from_status"), toStatus: purchaseStatus("to_status").notNull(),
  changedBy: uuid("changed_by").references(() => users.id), note: text("note"), createdAt: ts("created_at")
}, (t) => [index("prh_request_idx").on(t.requestId)]);

// ---- Sell flow ----
export const vehicleDrafts = pgTable("vehicle_drafts", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), vehicleId: uuid("vehicle_id").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}), createdAt: ts("created_at"), updatedAt: ts("updated_at")
}, (t) => [uniqueIndex("drafts_vehicle_uq").on(t.vehicleId), index("drafts_user_idx").on(t.userId)]);
export const vehicleDocuments = pgTable("vehicle_documents", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }), kind: text("kind").notNull(), storagePath: text("storage_path").notNull(),
  mimeType: text("mime_type").notNull(), sizeBytes: integer("size_bytes").notNull(), status: verificationStatus("status").notNull().default("pending"), createdAt: ts("created_at")
}, (t) => [index("vehicle_documents_vehicle_idx").on(t.vehicleId)]);
export const transactionRecords = pgTable("transaction_records", {
  id: id(), requestId: uuid("request_id").notNull().references(() => purchaseRequests.id), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id), buyerId: uuid("buyer_id").notNull().references(() => users.id),
  finalPrice: numeric("final_price", { precision: 12, scale: 2 }).notNull(), completedBy: uuid("completed_by").references(() => users.id), completedAt: ts("completed_at")
}, (t) => [uniqueIndex("transactions_request_uq").on(t.requestId)]);

// ---- Notifications and support ----
export const ticketStatus = pgEnum("ticket_status", ["open", "answered", "closed"]);
export const notifications = pgTable("notifications", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), title: text("title").notNull(), body: text("body").notNull(), link: text("link"),
  readAt: timestamp("read_at", { withTimezone: true }), createdAt: ts("created_at")
}, (t) => [index("notifications_user_idx").on(t.userId, t.readAt, t.createdAt)]);
export const supportTickets = pgTable("support_tickets", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id), subject: text("subject").notNull(), category: text("category").notNull().default("general"), priority: text("priority").notNull().default("normal"),
  status: ticketStatus("status").notNull().default("open"), createdAt: ts("created_at"), updatedAt: ts("updated_at")
}, (t) => [index("tickets_user_idx").on(t.userId), index("tickets_status_idx").on(t.status, t.category)]);
export const supportMessages = pgTable("support_messages", {
  id: id(), ticketId: uuid("ticket_id").notNull().references(() => supportTickets.id, { onDelete: "cascade" }), authorId: uuid("author_id").notNull().references(() => users.id),
  isStaff: boolean("is_staff").notNull().default(false), body: text("body").notNull(), createdAt: ts("created_at")
}, (t) => [index("support_messages_ticket_idx").on(t.ticketId, t.createdAt)]);

// ---- Password reset ----
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: id(), userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), tokenHash: text("token_hash").notNull(), purpose: text("purpose").notNull().default("reset"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), usedAt: timestamp("used_at", { withTimezone: true }), createdAt: ts("created_at")
}, (t) => [uniqueIndex("prt_hash_uq").on(t.tokenHash), index("prt_user_idx").on(t.userId)]);

// ---- Inspections, CMS, SEO, broadcasts ----
export const inspectionResult = pgEnum("inspection_result", ["ok", "attention", "fail"]);
export const inspections = pgTable("inspections", {
  id: id(), vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }), inspectorId: uuid("inspector_id").notNull().references(() => users.id),
  score: integer("score").notNull(), summary: text("summary"), createdAt: ts("created_at")
}, (t) => [index("inspections_vehicle_idx").on(t.vehicleId, t.createdAt)]);
export const inspectionItems = pgTable("inspection_items", {
  id: id(), inspectionId: uuid("inspection_id").notNull().references(() => inspections.id, { onDelete: "cascade" }), section: text("section").notNull(), name: text("name").notNull(),
  result: inspectionResult("result").notNull(), note: text("note")
}, (t) => [index("inspection_items_inspection_idx").on(t.inspectionId)]);
export const cmsPages = pgTable("cms_pages", {
  id: id(), slug: text("slug").notNull(), title: text("title").notNull(), description: text("description"), content: text("content").notNull(), status: text("status").notNull().default("draft"),
  updatedBy: uuid("updated_by").references(() => users.id), createdAt: ts("created_at"), updatedAt: ts("updated_at")
}, (t) => [uniqueIndex("cms_pages_slug_uq").on(t.slug)]);
export const seoMetadata = pgTable("seo_metadata", {
  id: id(), path: text("path").notNull(), metaTitle: text("meta_title"), metaDescription: text("meta_description"), noindex: boolean("noindex").notNull().default(false), updatedAt: ts("updated_at")
}, (t) => [uniqueIndex("seo_metadata_path_uq").on(t.path)]);
export const broadcasts = pgTable("broadcasts", {
  id: id(), title: text("title").notNull(), message: text("message").notNull(), link: text("link"), audience: text("audience").notNull(), recipients: integer("recipients").notNull(),
  sentBy: uuid("sent_by").references(() => users.id), createdAt: ts("created_at")
});
