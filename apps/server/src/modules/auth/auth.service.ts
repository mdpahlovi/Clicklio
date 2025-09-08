import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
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

        // If user does not exist
        if (!user) {
            throw new NotFoundException("Invalid email or password");
        }

        // If user is not verified
        if (!user.isVerify) {
            throw new BadRequestException("Your account is not verified. Please check your email to verify it.");
        }

        // If user has no password
        if (!user.password) {
            if (user.provider !== Provider.CREDENTIAL) {
                throw new BadRequestException(
                    `This account was created with ${user.provider.toLowerCase()}. Please sign in using ${user.provider.toLowerCase()}.`,
                );
            } else {
                throw new BadRequestException("No password is set for this account. Please reset your password to continue.");
            }
        }

        // If password does not match
        if (!(await this.hashService.compare(password, user.password))) {
            throw new NotFoundException("Invalid email or password");
        }

        const tokens = await this.jwtSignin(user);

        return {
            message: "Signed in successfully",
            data: { user, ...tokens },
        };
    }

    async signup(signupUserDto: SignupUserDto) {
        const { name, email, password } = signupUserDto;

        const user = await this.userRepository.findOne({ where: { email } });

        // If user already exists
        if (user) {
            if (!user.isVerify) {
                await this.userRepository.delete(user.id);
            } else {
                throw new BadRequestException(`An account with '${email}' already exists. Please sign in instead.`);
            }
        }

        const userPayload: DeepPartial<User> = {
            isActive: true,
            name,
            email,
            password: await this.hashService.hash(password),
            provider: Provider.CREDENTIAL,
            verifyToken: randomUUID(),
            verifyTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
        };

        const { error } = await this.emailService.verifyEmail({
            email: userPayload.email!,
            verifyToken: userPayload.verifyToken!,
        });

        if (error) {
            throw new BadRequestException("Could not send verification email. Please try again later.");
        }

        await this.userRepository.save(userPayload);

        return {
            message: "Account created successfully. Please check your email to verify your account.",
        };
    }

    async verifyEmail(verifyEmailDto: VerifyEmailDto) {
        const { token } = verifyEmailDto;

        const user = await this.userRepository.findOne({
            where: { verifyToken: token },
        });

        if (!user) {
            throw new BadRequestException("Invalid verification token");
        }

        // Check if token has expired
        if (user.verifyTokenExpiresAt && user.verifyTokenExpiresAt < new Date()) {
            throw new BadRequestException("Verification token has expired. Please request a new verification email.");
        }

        // Verify the user
        user.isVerify = true;
        user.verifyToken = null;
        user.verifyTokenExpiresAt = null;

        await this.userRepository.save(user);

        return {
            message: "Email verified successfully. You can now sign in.",
        };
    }

    async oAuthSignin(oAuthUserDto: OAuthUserDto) {
        const { name, email, photo, provider } = oAuthUserDto;

        let user = await this.userRepository.findOne({ where: { email } });

        if (user) {
            user.isVerify = true;
            user.name = name;
            user.photo = photo;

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
            message: `Signed in with ${provider.toLowerCase()} successfully`,
            data: { user, ...tokens },
        };
    }

    async jwtSignin(user: User) {
        const payload = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            photo: user.photo,
            otherInfo: user.otherInfo,
            createdAt: user.createdAt,
        };

        const accTokenKey = randomUUID();
        const refTokenKey = randomUUID();

        await this.redisService.client.setex(`auth:acc-token:${accTokenKey}`, 3600, this.jwtService.sign(payload, { expiresIn: "1h" }));
        await this.redisService.client.setex(`auth:ref-token:${refTokenKey}`, 604800, this.jwtService.sign(payload, { expiresIn: "7d" }));

        return { accessToken: accTokenKey, refreshToken: refTokenKey };
    }

    async updateProfile(body: Partial<User>, userId: string) {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user) {
            throw new NotFoundException("User not found");
        }

        user.isActive = body.isActive || user.isActive;
        user.name = body.name || user.name;
        user.phone = body.phone || user.phone;
        user.photo = body.photo || user.photo;
        user.otherInfo = body.otherInfo || user.otherInfo;

        await this.userRepository.save(user);

        return {
            message: "Profile updated successfully",
            data: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                photo: user.photo,
                otherInfo: user.otherInfo,
                createdAt: user.createdAt,
            },
        };
    }

    async signOut(req: Request) {
        const accTokenKey = req.headers.authorization?.split(" ")[1];
        const refTokenKey = req.headers["x-refresh-token"] as string;

        if (accTokenKey) await this.redisService.client.del(`auth:acc-token:${accTokenKey}`);
        if (refTokenKey) await this.redisService.client.del(`auth:ref-token:${refTokenKey}`);

        return {
            message: "Signed out successfully",
        };
    }
}
