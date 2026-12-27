import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import {
  AddPaymentMethodDto,
  AddPayoutAccountDto,
  ChangePasswordDto,
  UpdateNotificationsDto,
  UpdateProfileDto,
  UpdateSecurityDto,
} from './dtos/account.dto';
import { PaymentMethod, User, UserDocument } from './schemas/user.schema';

@Injectable()
export class AccountService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly configService: ConfigService,
  ) {}

  getAccount(userId: string) {
    return this.findActiveUser(userId);
  }

  async getFavoriteHotelIds(userId: string): Promise<string[]> {
    const user = await this.findActiveUser(userId);
    return (user.favoriteHotelIds ?? []).map((hotelId) => hotelId.toString());
  }

  async addFavorite(userId: string, hotelId: string): Promise<string[]> {
    this.validateHotelId(hotelId);
    const user = await this.findActiveUser(userId);
    user.favoriteHotelIds ??= [];
    if (!user.favoriteHotelIds.some((favoriteId) => favoriteId.toString() === hotelId)) {
      user.favoriteHotelIds.push(new Types.ObjectId(hotelId));
      await user.save();
    }
    return user.favoriteHotelIds.map((favoriteId) => favoriteId.toString());
  }

  async removeFavorite(userId: string, hotelId: string): Promise<string[]> {
    this.validateHotelId(hotelId);
    const user = await this.findActiveUser(userId);
    user.favoriteHotelIds = (user.favoriteHotelIds ?? []).filter(
      (favoriteId) => favoriteId.toString() !== hotelId,
    );
    await user.save();
    return user.favoriteHotelIds.map((favoriteId) => favoriteId.toString());
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.findActiveUser(userId);
    const normalizedEmail = dto.email.trim().toLowerCase();
    const duplicate = await this.userModel.exists({
      email: normalizedEmail,
      _id: { $ne: user._id },
    });
    if (duplicate) throw new ConflictException('Este e-mail já está cadastrado');
    user.name = dto.name.trim();
    user.email = normalizedEmail;
    user.phone = dto.phone?.trim() ?? '';
    user.address = dto.address?.trim() ?? '';
    user.bio = dto.bio?.trim() ?? '';
    return user.save();
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userModel.findOne({ _id: userId, active: { $ne: false } });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.password)))
      throw new UnauthorizedException('A senha atual está incorreta');
    const saltRounds = parseInt(this.configService.get<string>('SALT_ROUNDS', '10'), 10);
    user.password = await bcrypt.hash(dto.newPassword, saltRounds);
    await user.save();
  }

  async updateSecurity(userId: string, dto: UpdateSecurityDto) {
    const user = await this.findActiveUser(userId);
    user.twoFactorEnabled = dto.twoFactorEnabled;
    await user.save();
    return { twoFactorEnabled: user.twoFactorEnabled };
  }

  async updateNotifications(userId: string, dto: UpdateNotificationsDto) {
    const user = await this.findActiveUser(userId);
    user.notifications = dto;
    await user.save();
    return user.notifications;
  }

  async addPaymentMethod(userId: string, dto: AddPaymentMethodDto) {
    const user = await this.findActiveUser(userId);
    const cardNumber = dto.cardNumber.replace(/\s/g, '');
    const method: PaymentMethod = {
      id: randomUUID(),
      brand: this.detectBrand(cardNumber),
      last4: cardNumber.slice(-4),
      expiryMonth: dto.expiryMonth,
      expiryYear: dto.expiryYear,
      isDefault: user.paymentMethods.length === 0,
    };
    user.paymentMethods.push(method);
    await user.save();
    return method;
  }

  async setDefaultPaymentMethod(userId: string, paymentMethodId: string) {
    const user = await this.findActiveUser(userId);
    if (!user.paymentMethods.some((method) => method.id === paymentMethodId))
      throw new NotFoundException('Forma de pagamento não encontrada');
    user.paymentMethods.forEach((method) => (method.isDefault = method.id === paymentMethodId));
    await user.save();
    return user.paymentMethods;
  }

  async removePaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    const user = await this.findActiveUser(userId);
    const index = user.paymentMethods.findIndex((method) => method.id === paymentMethodId);
    if (index < 0) throw new NotFoundException('Forma de pagamento não encontrada');
    const [removed] = user.paymentMethods.splice(index, 1);
    if (removed.isDefault && user.paymentMethods[0]) user.paymentMethods[0].isDefault = true;
    await user.save();
  }

  async updatePayoutAccount(userId: string, dto: AddPayoutAccountDto) {
    const user = await this.findActiveUser(userId);
    user.payoutAccount = {
      bankName: dto.bankName.trim(),
      accountType: dto.accountType,
      last4: dto.accountNumber.slice(-4),
    };
    await user.save();
    return user.payoutAccount;
  }

  async deactivate(userId: string, password: string): Promise<void> {
    const user = await this.userModel.findOne({ _id: userId, active: { $ne: false } });
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new UnauthorizedException('A senha informada está incorreta');
    user.active = false;
    user.refreshTokenHash = undefined;
    await user.save();
  }

  private async findActiveUser(userId: string): Promise<UserDocument> {
    const user = await this.userModel.findOne({ _id: userId, active: { $ne: false } });
    if (!user) throw new NotFoundException('Conta não encontrada');
    return user as UserDocument;
  }

  private validateHotelId(hotelId: string): void {
    if (!Types.ObjectId.isValid(hotelId)) {
      throw new BadRequestException('Hotel inválido');
    }
  }

  private detectBrand(cardNumber: string): string {
    if (/^4/.test(cardNumber)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(cardNumber)) return 'Mastercard';
    if (/^3[47]/.test(cardNumber)) return 'American Express';
    return 'Cartão';
  }
}
