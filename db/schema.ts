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
    enum: ["batizado", "nao_batizado", "preparacao", "sem_registro"],
  }).notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: integer("created_at").notNull(),
});

export const leaderProfiles = sqliteTable("leader_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  phone: text("phone").notNull().default(""),
  ministry: text("ministry").notNull().default("Liderança"),
  bio: text("bio").notNull().default(""),
  accessRole: text("access_role", {
    enum: ["administrador", "lider"],
  }).notNull().default("lider"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const leaderAccounts = sqliteTable("leader_accounts", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  displayName: text("display_name").notNull(),
  phone: text("phone").notNull().default(""),
  ministry: text("ministry").notNull().default("Liderança"),
  bio: text("bio").notNull().default(""),
  accessRole: text("access_role", {
    enum: ["administrador", "lider", "regente"],
  }).notNull().default("lider"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});
