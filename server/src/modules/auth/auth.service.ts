import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "crypto";
import { Request } from "express";
import { EmailService } from "src/common/service/email.service";
import { HashService } from "src/common/service/hash.service";
import { RedisService } from "src/common/service/redis.service";
import { Provider, User } from "src/models/user.entity";
import { DeepPartial, Repository } from "typeorm";
import { OAuthUserDto, SigninUserDto, SignupUserDto, VerifyEmailDto } from "./auth.dto";

const AUTH_MESSAGES = {
    INVALID_CREDENTIALS: "Invalid email or password.",
    ACCOUNT_NOT_VERIFIED: "Please verify your email address to continue.",
    WRONG_AUTH_METHOD: "Please use the original sign-in method for this account.",
    NO_PASSWORD_SET: "Password not set. Please reset your password to continue.",
    ACCOUNT_EXISTS: "Unable to create account. Please try signing in.",
    INVALID_VERIFICATION_TOKEN: "Invalid or expired verification link. Please request a new one.",
    EXPIRED_VERIFICATION_TOKEN: "Verification link has expired. Please request a new verification email.",
    USER_NOT_FOUND: "User not found.",

    SIGNIN_SUCCESS: "Signed in successfully.",
    SIGNUP_SUCCESS: "Account created successfully. Please check your email to verify.",
    SIGNUP_RESEND: "Verification email sent. Please check your inbox.",
    EMAIL_VERIFIED: "Email verified successfully. You can now sign in.",
    EMAIL_ALREADY_VERIFIED: "Email already verified. You can now sign in.",
    OAUTH_SIGNIN_SUCCESS: (provider: string) => `Signed in with ${provider.toLowerCase()} successfully.`,
    PROFILE_UPDATED: "Profile updated successfully.",
    SIGNOUT_SUCCESS: "Signed out successfully.",
} as const;

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly hashService: HashService,
        private readonly jwtService: JwtService,
        private readonly redisService: RedisService,
        private readonly emailService: EmailService,
    ) {}

    async signin(signinUserDto: SigninUserDto) {
        const { email, password } = signinUserDto;

        const user = await this.userRepository.findOne({ where: { email } });

        if (!user) {
            throw new UnauthorizedException(AUTH_MESSAGES.INVALID_CREDENTIALS);
        }

        if (!user.isVerify) {
            throw new UnauthorizedException(AUTH_MESSAGES.ACCOUNT_NOT_VERIFIED);
        }

        if (!user.password) {
            if (user.provider !== Provider.CREDENTIAL) {
                throw new BadRequestException(AUTH_MESSAGES.WRONG_AUTH_METHOD);
            } else {
                throw new BadRequestException(AUTH_MESSAGES.NO_PASSWORD_SET);
            }
        }

        if (!(await this.hashService.compare(password, user.password))) {
            throw new UnauthorizedException(AUTH_MESSAGES.INVALID_CREDENTIALS);
        }

        const tokens = await this.jwtSignin(user);

        return {
            message: AUTH_MESSAGES.SIGNIN_SUCCESS,
            data: { user: this.sanitizeUser(user), ...tokens },
        };
    }

    async signup(signupUserDto: SignupUserDto) {
        const { name, email, password } = signupUserDto;

        const user = await this.userRepository.findOne({ where: { email } });

        if (user && user.isVerify) {
            throw new BadRequestException(AUTH_MESSAGES.ACCOUNT_EXISTS);
        }

        if (user) {
            user.verifyToken = randomUUID();
            user.verifyTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);

            await this.emailService.verifyEmail({
                email: user.email,
                verifyToken: user.verifyToken,
            });

            await this.userRepository.save(user);

            return {
                message: AUTH_MESSAGES.SIGNUP_RESEND,
            };
        } else {
            const userPayload: DeepPartial<User> = {
                isActive: true,
                name,
                email,
                password: await this.hashService.hash(password),
                provider: Provider.CREDENTIAL,
                verifyToken: randomUUID(),
                verifyTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
            };

            await this.emailService.verifyEmail({
                email: userPayload.email!,
                verifyToken: userPayload.verifyToken!,
            });

            await this.userRepository.save(userPayload);

            return {
                message: AUTH_MESSAGES.SIGNUP_SUCCESS,
            };
        }
    }

    async verifyEmail(verifyEmailDto: VerifyEmailDto) {
        const { token } = verifyEmailDto;

        const user = await this.userRepository.findOne({
            where: { verifyToken: token },
        });

        if (!user) {
            throw new BadRequestException(AUTH_MESSAGES.INVALID_VERIFICATION_TOKEN);
        }

        if (user.isVerify) {
            return {
                message: AUTH_MESSAGES.EMAIL_ALREADY_VERIFIED,
            };
        }

        if (user.verifyTokenExpiresAt && user.verifyTokenExpiresAt < new Date()) {
            throw new BadRequestException(AUTH_MESSAGES.EXPIRED_VERIFICATION_TOKEN);
        }

        user.isVerify = true;
        user.verifyTokenExpiresAt = null;

        await this.userRepository.save(user);

        return {
            message: AUTH_MESSAGES.EMAIL_VERIFIED,
        };
    }

    async oAuthSignin(oAuthUserDto: OAuthUserDto) {
        const { name, email, photo, provider } = oAuthUserDto;

        let user = await this.userRepository.findOne({ where: { email } });

        if (user) {
            user.isVerify = true;
            user.name = name;
            user.photo = photo;
            user.provider = provider;

            user = await this.userRepository.save(user);
        } else {
            const createUserPayload: DeepPartial<User> = {
                isActive: true,
                isVerify: true,
                name,
                email,
                photo,
                provider,
            };

            user = await this.userRepository.save(createUserPayload);
        }

        const tokens = await this.jwtSignin(user);

        return {
            message: AUTH_MESSAGES.OAUTH_SIGNIN_SUCCESS(provider),
            data: { user: this.sanitizeUser(user), ...tokens },
        };
    }

    async jwtSignin(user: User) {
        const payload = this.sanitizeUser(user);

        const accTokenKey = randomUUID();
        const refTokenKey = randomUUID();

        await this.redisService.client.setex(`auth:acc-token:${accTokenKey}`, 3600, this.jwtService.sign(payload, { expiresIn: "1h" }));
        await this.redisService.client.setex(`auth:ref-token:${refTokenKey}`, 604800, this.jwtService.sign(payload, { expiresIn: "7d" }));

        return { accessToken: accTokenKey, refreshToken: refTokenKey };
    }

    async updateProfile(body: Partial<User>, userId: string) {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user) {
            throw new NotFoundException(AUTH_MESSAGES.USER_NOT_FOUND);
        }

        user.name = body.name !== undefined ? body.name : user.name;
        user.phone = body.phone !== undefined ? body.phone : user.phone;
        user.photo = body.photo !== undefined ? body.photo : user.photo;
        user.otherInfo = body.otherInfo !== undefined ? body.otherInfo : user.otherInfo;

        await this.userRepository.save(user);

        return {
            message: AUTH_MESSAGES.PROFILE_UPDATED,
            data: this.sanitizeUser(user),
        };
    }

    async signOut(req: Request) {
        const accTokenKey = req.headers.authorization?.split(" ")[1];
        const refTokenKey = req.headers["x-refresh-token"] as string;

        if (accTokenKey) await this.redisService.client.del(`auth:acc-token:${accTokenKey}`);
        if (refTokenKey) await this.redisService.client.del(`auth:ref-token:${refTokenKey}`);

        return {
            message: AUTH_MESSAGES.SIGNOUT_SUCCESS,
        };
    }

    sanitizeUser(user: User) {
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            photo: user.photo,
            otherInfo: user.otherInfo,
            createdAt: user.createdAt,
        };
    }
}
