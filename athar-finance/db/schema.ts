import { integer, sqliteTable, text, index } from "drizzle-orm/sqlite-core";
export const books=sqliteTable("books",{owner:text("owner").primaryKey(),v:integer("v").notNull().default(0),data:text("data").notNull()})
export const tests=sqliteTable("tests",{id:text("id").primaryKey(),owner:text("owner").notNull(),cfg:text("cfg").notNull(),closed:integer("closed").notNull().default(0)},t=>[index("testowner").on(t.owner)])
export const runs=sqliteTable("runs",{id:text("id").primaryKey(),exam:text("exam").notNull(),sid:text("sid").notNull(),device:text("device").notNull(),v:integer("v").notNull().default(0),data:text("data").notNull()},t=>[index("runexam").on(t.exam)])
export const shares=sqliteTable("shares",{id:text("id").primaryKey(),owner:text("owner").notNull(),expiry:integer("expiry").notNull(),payload:text("payload").notNull()},t=>[index("shareowner").on(t.owner)])
