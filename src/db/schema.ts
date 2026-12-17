import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const psychologists = pgTable("psychologists", {
  id: serial("id").primaryKey(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  token: varchar("token", { length: 128 }).primaryKey(),
  psychologistId: integer("psychologist_id")
    .notNull()
    .references(() => psychologists.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
});

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  psychologistId: integer("psychologist_id")
    .notNull()
    .references(() => psychologists.id, { onDelete: "cascade" }),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  birthDate: varchar("birth_date", { length: 10 }),
  gender: varchar("gender", { length: 20 }),
  school: varchar("school", { length: 200 }),
  parentName: varchar("parent_name", { length: 160 }),
  parentContact: varchar("parent_contact", { length: 120 }),
  referralReason: text("referral_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// type: test | text | image | observation | interview
export const records = pgTable("records", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 20 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull().default(""),
  data: jsonb("data"),
  imageData: text("image_data"),
  analysis: jsonb("analysis"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  specialist: jsonb("specialist").notNull(),
  parent: jsonb("parent").notNull(),
  source: varchar("source", { length: 20 }).notNull(),
  recordCount: integer("record_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
