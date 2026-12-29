/** True for a PostgreSQL unique-violation, whether raised directly or wrapped by the ORM. */
export const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505" || (e as { cause?: { code?: string } })?.cause?.code === "23505";
export const isForeignKeyViolation = (e: unknown) => (e as { code?: string })?.code === "23503" || (e as { cause?: { code?: string } })?.cause?.code === "23503";
