import { UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { AuthService } from './auth.service';
import { UserRole } from './schemas/user.schema';

describe('AuthService session tokens', () => {
  const user = {
    _id: { toString: () => 'user-id' },
    email: 'user@example.com',
    role: UserRole.USER,
    toJSON: () => ({ _id: 'user-id', email: 'user@example.com', role: UserRole.USER }),
  };

  const userModel = {
    updateOne: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
  };
  const configService = {
    get: jest.fn((key: string, fallback?: string) => {
      const values: Record<string, string> = {
        JWT_SECRET: 'access-secret',
        REFRESH_TOKEN_SECRET: 'refresh-secret',
        REFRESH_TOKEN_EXPIRATION: '7d',
      };
      return values[key] ?? fallback;
    }),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(userModel as never, jwtService as never, configService as never);
  });

  it('stores only the refresh token hash during login', async () => {
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');
    userModel.updateOne.mockResolvedValue({ acknowledged: true });

    const result = await service.login(user as never);

    expect(result).toEqual({
      access_token: 'access-token',
      refresh_token: 'refresh-token',
      user: { _id: 'user-id', email: 'user@example.com', role: UserRole.USER },
    });
    expect(userModel.updateOne).toHaveBeenCalledWith(
      { _id: user._id },
      {
        $set: {
          refreshTokenHash: createHash('sha256').update('refresh-token').digest('hex'),
        },
      },
    );
    expect(jwtService.signAsync.mock.calls[1][0]).toEqual({
      sub: 'user-id',
      type: 'refresh',
      jti: expect.any(String),
    });
  });

  it('rotates the refresh token atomically', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 'user-id', type: 'refresh' });
    jwtService.signAsync
      .mockResolvedValueOnce('new-access-token')
      .mockResolvedValueOnce('new-refresh-token');
    userModel.findOne.mockResolvedValue(user);
    userModel.findOneAndUpdate.mockResolvedValue(user);

    const result = await service.refreshSession('old-refresh-token');
    const oldHash = createHash('sha256').update('old-refresh-token').digest('hex');
    const newHash = createHash('sha256').update('new-refresh-token').digest('hex');

    expect(result).toEqual({
      access_token: 'new-access-token',
      refresh_token: 'new-refresh-token',
    });
    expect(userModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: user._id, refreshTokenHash: oldHash },
      { $set: { refreshTokenHash: newHash } },
      { new: true },
    );
  });

  it('rejects reuse when the atomic rotation no longer finds the old hash', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 'user-id', type: 'refresh' });
    jwtService.signAsync
      .mockResolvedValueOnce('new-access-token')
      .mockResolvedValueOnce('new-refresh-token');
    userModel.findOne.mockResolvedValue(user);
    userModel.findOneAndUpdate.mockResolvedValue(null);

    await expect(service.refreshSession('already-used-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
