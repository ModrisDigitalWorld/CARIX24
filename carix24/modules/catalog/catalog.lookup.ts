import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { brands, carModels, carVariants, hubs } from "@/db/schema";
export const activeBrands = () => db.select({ id: brands.id, name: brands.name }).from(brands).where(eq(brands.isActive, true)).orderBy(asc(brands.name));
export const modelsByBrand = (brandId: string) => db.select({ id: carModels.id, name: carModels.name }).from(carModels).where(eq(carModels.brandId, brandId)).orderBy(asc(carModels.name));
export const variantsByModel = (modelId: string) => db.select({ id: carVariants.id, name: carVariants.name, fuel: carVariants.fuelType, transmission: carVariants.transmission }).from(carVariants).where(eq(carVariants.modelId, modelId)).orderBy(asc(carVariants.name));
export const activeHubs = () => db.select({ id: hubs.id, name: hubs.name, city: hubs.city }).from(hubs).where(and(eq(hubs.isActive, true))).orderBy(asc(hubs.name));
