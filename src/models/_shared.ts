import mongoose, { Schema, type Model } from "mongoose";

/** Localized text: Spanish required, English optional (falls back to Spanish). */
export const LocalizedString = {
  es: { type: String, default: "", trim: true },
  en: { type: String, default: "", trim: true },
};

export type Localized = { es: string; en?: string };

/** Return an existing model in dev/hot-reload or create it. */
export function model<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

export { Schema };
