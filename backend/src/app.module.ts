import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { PromotionsModule } from './modules/promotions/promotions.module';
import { AuthModule } from './auth/auth.module';
import { ReservationsModule } from './modules/reservations/reservations.module';
import { HotelModule } from './modules/hotel/hotel.module';
import { HealthController } from './health.controller';
import { RequestContextMiddleware } from './common/middleware/request-context.middleware';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URI'),
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    PromotionsModule,
    ReservationsModule,
    HotelModule,
  ],
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
