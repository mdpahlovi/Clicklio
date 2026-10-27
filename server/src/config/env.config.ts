export const config = () => ({
    nodeEnv: process.env.NODE_ENV,
    port: process.env.PORT || 4000,
    appName: process.env.APP_NAME,
    apiPrefix: process.env.API_PREFIX,
    appVersion: process.env.APP_VERSION,
    client: process.env.CLIENT,

    betterAuth: {
        url: process.env.BETTER_AUTH_URL,
        secret: process.env.BETTER_AUTH_SECRET,
    },

    databaseUrl: process.env.DATABASE_URL,

    redisUrl: process.env.REDIS_URL,

    email: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },

    google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
});
