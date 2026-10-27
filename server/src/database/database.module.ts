import { Global, Module } from "@nestjs/common";
import { DatabaseService } from "src/database/database.service";
import { db } from "src/database/db";

@Global()
@Module({
    providers: [{ provide: DatabaseService, useValue: db }],
    exports: [DatabaseService],
})
export class DatabaseModule {}
