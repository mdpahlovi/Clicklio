import { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "src/database/schema";

export abstract class DatabaseService extends NodePgDatabase<typeof schema> {}
