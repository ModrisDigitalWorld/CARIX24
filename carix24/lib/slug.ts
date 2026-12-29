export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
export const vehicleSlug = (parts: (string | number)[], suffix: string) => `${slugify(parts.join(" "))}-${suffix}`;
