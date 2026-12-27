import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

function futureDate(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

describe('Fluxo principal (e2e)', () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let userId: string | undefined;
  let reservationId: string | undefined;
  const email = 'e2e-' + Date.now() + '@example.com';
  const password = 'e2e-seguro-123';
  const checkIn = futureDate(180);
  const checkOut = futureDate(182);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    connection = app.get<Connection>(getConnectionToken());
  });

  it('executa cadastro, login, busca, reserva, histórico e cancelamento', async () => {
    const registration = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Usuário E2E', email, password })
      .expect(201);
    userId = registration.body._id;

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: '  ' + email.toUpperCase() + '  ', password })
      .expect(200);
    const accessToken = login.body.access_token as string;
    expect(accessToken).toBeTruthy();
    expect(login.headers['set-cookie']?.join(';')).toContain('refresh_token=');

    const hotels = await request(app.getHttpServer())
      .get('/hotels?city=Recife&guests=1&checkIn=' + checkIn + '&checkOut=' + checkOut)
      .expect(200);
    expect(hotels.body.data.length).toBeGreaterThan(0);
    const hotel = hotels.body.data[0];
    const room = hotel.rooms[0];

    const reservation = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', 'Bearer ' + accessToken)
      .send({
        hotelId: hotel._id,
        roomIds: [room._id],
        checkIn,
        checkOut,
        adultsCount: 1,
        childrenUnder5Count: 0,
      })
      .expect(201);
    reservationId = reservation.body._id;
    expect(reservation.body.status).toBe('confirmed');

    const history = await request(app.getHttpServer())
      .get('/reservations/history')
      .set('Authorization', 'Bearer ' + accessToken)
      .expect(200);
    expect(history.body.some((item: { _id: string }) => item._id === reservationId)).toBe(true);

    await request(app.getHttpServer())
      .get('/reservations/admin/all')
      .set('Authorization', 'Bearer ' + accessToken)
      .expect(403);

    const cancelled = await request(app.getHttpServer())
      .patch('/reservations/' + reservationId + '/cancel')
      .set('Authorization', 'Bearer ' + accessToken)
      .expect(200);
    expect(cancelled.body.status).toBe('cancelled');
  });

  it('expõe saúde e rejeita acesso protegido sem JWT', async () => {
    await request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
    await request(app.getHttpServer()).get('/reservations/history').expect(401);
  });

  afterAll(async () => {
    if (reservationId) {
      await connection.collection('reservations').deleteOne({ _id: new Types.ObjectId(reservationId) });
    }
    if (userId) {
      await connection.collection('users').deleteOne({ _id: new Types.ObjectId(userId) });
    }
    await app.close();
  });
});
