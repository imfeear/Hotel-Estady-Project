import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
export enum HolidayScope {
  GLOBAL = 'global',
  LOCAL = 'local',
}
@Schema({ timestamps: true })
export class Promotion extends Document {
  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  startDate!: Date;

  @Prop({ required: true })
  endDate!: Date;

  @Prop({ required: true, enum: HolidayScope })
  scope!: HolidayScope;

  @Prop({
    required: function (this: Promotion) {
      return this.scope === HolidayScope.LOCAL;
    },
  })
  country?: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Hotel' }] })
  hotelIds?: Types.ObjectId[];
}

export const PromotionSchema = SchemaFactory.createForClass(Promotion);
