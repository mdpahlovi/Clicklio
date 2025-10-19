import * as dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";

dotenv.config();

export default defineConfig({
    schema: "./src/database/schema/*.ts",
    out: "./src/database/migration",
    dialect: "postgresql",
    dbCredentials: {
        url: process.env.DATABASE_URL!,
        ssl: true,
    },
    verbose: true,
    strict: true,
});
