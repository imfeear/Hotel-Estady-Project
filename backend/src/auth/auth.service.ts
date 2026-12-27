import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'node:crypto';
import { User, UserDocument, UserRole } from './schemas/user.schema';
import { RegisterDto } from './dtos/register.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  //Roda automaticamente quando o banco e o módulo inicializam
  async onModuleInit() {
    const adminEmail = 'admin@jalahoteis.com';
    const adminPassword = 'admin123';

    const existingAdmin = await this.userModel.findOne({ email: adminEmail });

    if (!existingAdmin) {
      const saltRounds = parseInt(this.configService.get<string>('SALT_ROUNDS', '10'), 10);
      const hashedPassword = await bcrypt.hash(adminPassword, saltRounds);

      await this.userModel.create({
        name: 'Jala Hotéis',
        email: adminEmail,
        password: hashedPassword,
        role: UserRole.ADMIN,
      });

      this.logger.log('Conta administrativa de desenvolvimento criada.');
    }
  }

  async register(dto: RegisterDto): Promise<UserDocument> {
    const normalizedEmail = this.normalizeEmail(dto.email);
    const existingUser = await this.userModel.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ConflictException('Este e-mail já está cadastrado');
    }

    const saltRounds = parseInt(this.configService.get<string>('SALT_ROUNDS', '10'), 10);
    const hashedPassword = await bcrypt.hash(dto.password, saltRounds);

    const user = new this.userModel({
      name: dto.name,
      email: normalizedEmail,
      password: hashedPassword,
      role: UserRole.USER, // Garante que registros públicos sejam apenas 'user'
    });

    return user.save();
  }

  async validateUser(email: string, password: string): Promise<UserDocument> {
    const user = await this.userModel.findOne({
      email: this.normalizeEmail(email),
      active: { $ne: false },
    });
    if (!user) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    return user;
  }

  async login(user: UserDocument) {
    const tokens = await this.createSessionTokens(user);

    await this.userModel.updateOne(
      { _id: user._id },
      { $set: { refreshTokenHash: this.hashToken(tokens.refresh_token) } },
    );

    return {
      ...tokens,
      user: user.toJSON(),
    };
  }

  async refreshSession(refreshToken: string) {
    const payload = await this.verifyRefreshToken(refreshToken);
    const currentHash = this.hashToken(refreshToken);
    const user = await this.userModel.findOne({
      _id: payload.sub,
      active: { $ne: false },
      refreshTokenHash: currentHash,
    });

    if (!user) {
      throw new UnauthorizedException('Sessão inválida ou expirada');
    }

    const tokens = await this.createSessionTokens(user);
    const rotatedUser = await this.userModel.findOneAndUpdate(
      { _id: user._id, refreshTokenHash: currentHash },
      { $set: { refreshTokenHash: this.hashToken(tokens.refresh_token) } },
      { new: true },
    );

    if (!rotatedUser) {
      throw new UnauthorizedException('Refresh token já utilizado');
    }

    return tokens;
  }

  async revokeRefreshToken(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;

    await this.userModel.updateOne(
      { refreshTokenHash: this.hashToken(refreshToken) },
      { $unset: { refreshTokenHash: 1 } },
    );
  }

  private async createSessionTokens(user: UserDocument) {
    const accessPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const refreshExpiresIn = this.configService.get<JwtSignOptions['expiresIn']>(
      'REFRESH_TOKEN_EXPIRATION',
      '7d',
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload),
      this.jwtService.signAsync(
        { sub: user._id.toString(), type: 'refresh', jti: randomUUID() },
        { secret: this.getRefreshSecret(), expiresIn: refreshExpiresIn },
      ),
    ]);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  private async verifyRefreshToken(token: string): Promise<{ sub: string; type: string }> {
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string; type: string }>(token, {
        secret: this.getRefreshSecret(),
      });

      if (payload.type !== 'refresh' || !payload.sub) {
        throw new Error('Invalid refresh token payload');
      }

      return payload;
    } catch {
      throw new UnauthorizedException('Sessão inválida ou expirada');
    }
  }

  private getRefreshSecret(): string {
    const secret =
      this.configService.get<string>('REFRESH_TOKEN_SECRET') ??
      this.configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new Error('REFRESH_TOKEN_SECRET or JWT_SECRET must be defined');
    }

    return secret;
  }


  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
