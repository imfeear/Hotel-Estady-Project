import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { RoomType } from '../../../common/enums/room-type.enum';

@Schema({ _id: true })
export class Room {
  @Prop({ type: String, enum: RoomType, default: RoomType.STANDARD }) type!: RoomType;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true }) description!: string;
  @Prop({ required: true }) adultsCapacity!: number;
  @Prop({ required: true }) childrenCapacity!: number;
  @Prop({ required: true }) price!: number;
}
export const RoomSchema = SchemaFactory.createForClass(Room);
export type HotelDocument = HydratedDocument<Hotel>;

@Schema({ _id: false })
export class HotelHost {
  @Prop({ required: true }) name!: string;
  @Prop() avatarUrl?: string;
  @Prop() bio?: string;
  @Prop({ default: false }) isSuperhost!: boolean;
}
export const HotelHostSchema = SchemaFactory.createForClass(HotelHost);

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Hotel {
  @Prop({ type: Types.ObjectId, ref: 'User', index: true }) createdBy?: Types.ObjectId;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true }) description!: string;
  @Prop({ required: true }) city!: string;
  @Prop({ required: true }) country!: string;
  @Prop({ required: true, min: -90, max: 90 }) latitude!: number;
  @Prop({ required: true, min: -180, max: 180 }) longitude!: number;
  @Prop({ required: true }) imageUrl!: string;
  @Prop({ type: [String], default: [] }) categories!: string[];
  @Prop({ type: HotelHostSchema, required: true }) host!: HotelHost;
  @Prop({ required: true }) price!: number;
  @Prop({ required: true }) rating!: number;
  @Prop({ required: true }) dateRange!: string;
  @Prop() badge?: string;
  @Prop({
    default:
      'Cancelamento gratuito nas primeiras 48 horas. Apos esse periodo, consulte as condicoes da hospedagem.',
  })
  cancellationPolicy!: string;
  @Prop({ type: [RoomSchema], default: [] }) rooms!: Room[];
}
export const HotelSchema = SchemaFactory.createForClass(Hotel);
HotelSchema.virtual('activePromotions', {
  ref: 'Promotion',
  localField: '_id',
  foreignField: 'hotelIds',
  justOne: false,
});
