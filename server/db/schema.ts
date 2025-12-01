import { relations } from "drizzle-orm";
import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const employeeTable = pgTable("employee", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  available: boolean("available").notNull().default(true),
});

export const stationTable = pgTable("station", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  area: text("area").notNull(),
  address: text("address").notNull(),
  latitude: integer("latitude").notNull(),
  longitude: integer("longitude").notNull(),
});

export const taskTable = pgTable("task", {
  id: serial("id").primaryKey(),
  assignee: integer("assignee"),
  from: integer("from").notNull(),
  to: integer("to").notNull(),
  finished: boolean("finished").notNull().default(false),
  updateAt: timestamp("update_at")
    .notNull()
    .$onUpdate(() => new Date()),
});

export const employeeRelations = relations(employeeTable, ({ many }) => ({
  tasks: many(taskTable),
}));

export const stationRelations = relations(stationTable, ({ many }) => ({
  tasks: many(taskTable),
}));

export const taskRelations = relations(taskTable, ({ one }) => ({
  assignee: one(employeeTable, {
    fields: [taskTable.assignee],
    references: [employeeTable.id],
  }),
  from: one(stationTable, {
    fields: [taskTable.id],
    references: [stationTable.id],
  }),
  to: one(stationTable, {
    fields: [taskTable.id],
    references: [stationTable.id],
  }),
}));
