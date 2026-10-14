import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const members = sqliteTable("members", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  fullName: text("full_name").notNull(),
  birthDate: text("birth_date").notNull(),
  phone: text("phone").notNull(),
  neighborhood: text("neighborhood").notNull(),
  role: text("role").notNull(),
  baptismStatus: text("baptism_status", {
    enum: ["batizado", "nao_batizado", "preparacao"],
  }).notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: integer("created_at").notNull(),
});
