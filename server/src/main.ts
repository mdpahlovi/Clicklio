import { ConsoleLogger, ValidationPipe, VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { type NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
    const logger = new ConsoleLogger({
        logLevels: ["warn", "error", "log", "debug", "verbose", "fatal"],
        prefix: "Clicklio",
        timestamp: true,
    });

    const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });
    const configService = app.get(ConfigService);

    // Security
    app.use(helmet());

    // Trust first proxy hop for correct req.ip behind reverse proxy
    app.set("trust proxy", 1);

    // Cookie parser
    app.use(cookieParser());

    // CORS
    const clientOrigins = (configService.get<string>("client") ?? "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);
    const allowAll = clientOrigins.includes("*");

    app.enableCors({
        origin: allowAll ? true : clientOrigins,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "Accept", "Origin", "X-Requested-With"],
        credentials: true,
    });

    // Global validation pipe
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            transformOptions: {
                enableImplicitConversion: true,
            },
        }),
    );

    // API versioning
    app.enableVersioning({
        type: VersioningType.URI,
        defaultVersion: "1",
    });

    // Global prefix
    const apiPrefix = configService.get<string>("apiPrefix");
    app.setGlobalPrefix(apiPrefix || "api");

    // Port
    const port = configService.get<number>("port");
    await app.listen(port || 4000);

    logger.log(`Application is running on: ${await app.getUrl()}`);
}

void bootstrap();
