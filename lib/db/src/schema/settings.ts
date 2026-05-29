import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  siteName: text("site_name").notNull().default("Cloud Recon"),
  logoUrl: text("logo_url"),
  btcAddress: text("btc_address").notNull().default("bc1q8veehz4qk49dn9uc04dta9cecggh47vqfh478e"),
  footerText: text("footer_text").notNull().default("TACTICALMOTION"),
  contactEmail: text("contact_email").notNull().default("contact@cloudrecon.com"),
  contactPhone: text("contact_phone").notNull().default("+1 (555) 000-0000"),
  contactAddress: text("contact_address"),
  btcEnabled: boolean("btc_enabled").notNull().default(true),
  giftCardEnabled: boolean("gift_card_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true, updatedAt: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
