import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum HotelApplicationStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Schema({ timestamps: true })
export class HotelApplication {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  applicantId!: Types.ObjectId;

  @Prop()
  applicantEmail?: string;

  @Prop({ type: Object, required: true })
  hotel!: Record<string, unknown>;

  @Prop({
    type: String,
    enum: HotelApplicationStatus,
    default: HotelApplicationStatus.PENDING,
    index: true,
  })
  status!: HotelApplicationStatus;

  @Prop()
  rejectionReason?: string;

  @Prop()
  reviewedAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Hotel' })
  hotelId?: Types.ObjectId;

  createdAt!: Date;
  updatedAt!: Date;
}

export type HotelApplicationDocument = HydratedDocument<HotelApplication>;
export const HotelApplicationSchema = SchemaFactory.createForClass(HotelApplication);
