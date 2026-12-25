import * as dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";

dotenv.config();

export default defineConfig({
    schema: "./src/database/schema/*.ts",
    out: "./src/database/migration",
    dialect: "postgresql",
    migrations: {
        schema: "public",
    },
    dbCredentials: {
        url: process.env.DATABASE_URL!,
    },
    verbose: true,
    strict: true,
});
