"use server";
// Repeat validation on the server (MON-01).
import { profileYup, type Profile } from "./schemas";

export async function validateProfileOnServer(data: Profile) {
  try {
    const clean = await profileYup.validate(data, { abortEarly: false, stripUnknown: true });
    return { ok: true as const, message: `Data validated on the server for ${clean.name}.` };
  } catch {
    return { ok: false as const, message: "The server rejected the data." };
  }
}
