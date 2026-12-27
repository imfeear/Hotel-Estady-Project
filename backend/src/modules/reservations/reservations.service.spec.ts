import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ReservationStatus } from '../../common/enums/reservation-status.enum';
import { ReservationsService } from './reservations.service';

describe('ReservationsService cancellation policy', () => {
  const userId = new Types.ObjectId().toString();
  const reservationId = new Types.ObjectId().toString();
  let reservationModel: { findOne: jest.Mock };
  let service: ReservationsService;

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2026-01-01T00:00:00.000Z').getTime());
    reservationModel = { findOne: jest.fn() };
    service = new ReservationsService(
      reservationModel as never,
      {} as never,
      {} as never,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  function ownedReservation(checkIn: string, status = ReservationStatus.CONFIRMED) {
    const reservation = {
      _id: new Types.ObjectId(reservationId),
      checkIn: new Date(checkIn),
      status,
      save: jest.fn().mockResolvedValue(undefined),
    };
    reservation.save.mockResolvedValue(reservation);
    reservationModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(reservation),
    });
    return reservation;
  }

  it('allows cancellation when check-in is more than three days away', async () => {
    const reservation = ownedReservation('2026-01-05T00:00:00.001Z');

    await expect(service.cancel(userId, reservationId)).resolves.toBe(reservation);
    expect(reservation.status).toBe(ReservationStatus.CANCELLED);
    expect(reservation.cancelledAt).toBeInstanceOf(Date);
    expect(reservation.save).toHaveBeenCalledTimes(1);
  });

  it('blocks cancellation exactly three days before check-in', async () => {
    ownedReservation('2026-01-04T00:00:00.000Z');

    await expect(service.cancel(userId, reservationId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('blocks cancellation for a non-confirmed reservation', async () => {
    ownedReservation('2026-01-10T00:00:00.000Z', ReservationStatus.IN_PROGRESS);

    await expect(service.cancel(userId, reservationId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('does not expose reservations owned by another user', async () => {
    reservationModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.cancel(userId, reservationId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
