import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { PromotionType } from '../../../common/enums/promotion-type.enum';
import { ReservationStatus } from '../../../common/enums/reservation-status.enum';

export type ReservationDocument = HydratedDocument<Reservation>;

@Schema({ timestamps: true })
export class Reservation {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId }], required: true })
  roomIds!: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'Hotel', required: true })
  hotelId!: Types.ObjectId;

  @Prop({ required: true })
  checkIn!: Date;

  @Prop({ required: true })
  checkOut!: Date;

  @Prop({ required: true, min: 1 })
  adultsCount!: number;

  @Prop({ required: true, min: 0, default: 0 })
  childrenUnder5Count!: number;

  @Prop({
    type: String,
    enum: ReservationStatus,
    default: ReservationStatus.CONFIRMED,
    required: true,
  })
  status!: ReservationStatus;

  @Prop({ required: true, min: 0 })
  roomCost!: number;

  @Prop({ required: true, min: 0 })
  cleaningFee!: number;

  @Prop({ required: true, min: 0 })
  serviceFee!: number;

  @Prop({ type: String, enum: PromotionType, default: null })
  appliedPromotion!: PromotionType | null;

  @Prop({ required: true, min: 0, max: 100, default: 0 })
  appliedPromotionPercentage!: number;

  @Prop({ required: true, min: 0, default: 0 })
  discountAmount!: number;

  @Prop({ required: true, min: 0 })
  finalCost!: number;

  @Prop()
  confirmedAt?: Date;

  @Prop()
  cancelledAt?: Date;

  @Prop({ required: true, unique: true })
  confirmationCode!: string;

  @Prop({ default: false })
  isCheckedIn!: boolean;

  @Prop({ default: false })
  isCheckedOut!: boolean;

  // 👇 Novos campos para registrar os horários exatos
  @Prop()
  actualCheckInAt?: Date;

  @Prop()
  actualCheckOutAt?: Date;
}

export const ReservationSchema = SchemaFactory.createForClass(Reservation);

ReservationSchema.index({ userId: 1, createdAt: -1 });
ReservationSchema.index({ hotelId: 1, roomIds: 1, status: 1, checkIn: 1, checkOut: 1 });
