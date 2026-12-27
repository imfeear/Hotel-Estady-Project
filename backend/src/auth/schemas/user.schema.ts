import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

export interface NotificationPreferences {
  reservations: boolean;
  messages: boolean;
  offers: boolean;
}

export interface PaymentMethod {
  id: string;
  brand: string;
  last4: string;
  expiryMonth: number;
  expiryYear: number;
  isDefault: boolean;
}

export interface PayoutAccount {
  bankName: string;
  accountType: string;
  last4: string;
}

@Schema({
  timestamps: true,
  toJSON: {
    transform(_doc, ret: Record<string, unknown>) {
      delete ret.password;
      delete ret.refreshTokenHash;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true }) name!: string;
  @Prop({ required: true, unique: true, index: true, lowercase: true, trim: true }) email!: string;
  @Prop({ required: true }) password!: string;
  @Prop({ required: true, enum: UserRole, default: UserRole.USER }) role!: string;
  @Prop({ select: false }) refreshTokenHash?: string;
  @Prop({ default: '' }) phone!: string;
  @Prop({ default: '' }) address!: string;
  @Prop({ default: '' }) bio!: string;
  @Prop({ type: [{ type: Types.ObjectId, ref: 'Hotel' }], default: [] })
  favoriteHotelIds!: Types.ObjectId[];

  @Prop({
    type: { reservations: Boolean, messages: Boolean, offers: Boolean },
    default: { reservations: true, messages: true, offers: false },
    _id: false,
  })
  notifications!: NotificationPreferences;

  @Prop({
    type: [
      {
        id: String,
        brand: String,
        last4: String,
        expiryMonth: Number,
        expiryYear: Number,
        isDefault: Boolean,
        _id: false,
      },
    ],
    default: [],
  })
  paymentMethods!: PaymentMethod[];

  @Prop({
    type: { bankName: String, accountType: String, last4: String },
    default: null,
    _id: false,
  })
  payoutAccount?: PayoutAccount | null;

  @Prop({ default: true }) active!: boolean;
  @Prop({ default: false }) twoFactorEnabled!: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
