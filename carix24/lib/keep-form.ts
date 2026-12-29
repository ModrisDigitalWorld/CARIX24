import { startTransition, type FormEvent } from "react";
/** React 19 clears an uncontrolled form after every action, which wipes what the user typed when validation fails.
 *  Submitting through onSubmit + startTransition keeps the same server action and pending state but leaves the fields alone. */
export const keepForm = (action: (fd: FormData) => void) => (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); };
