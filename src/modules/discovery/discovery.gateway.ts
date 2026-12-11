import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { createCorsOptions } from '../../config/cors.config';
import {
  AuthSessionService,
  SessionJwtPayload,
} from '../auth/auth-session.service';

@WebSocketGateway({
  namespace: '/discovery',
  cors: createCorsOptions({ methods: ['GET', 'POST'] }),
})
export class DiscoveryGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(DiscoveryGateway.name);

  @WebSocketServer()
  server?: Server;

  private readonly socketUsers = new Map<string, string>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = this.extractToken(client);
      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload =
        await this.jwtService.verifyAsync<SessionJwtPayload>(token);
      const session = await this.authSessionService.validatePayload(payload);

      await client.join(`users:${session.userId}`);
      this.socketUsers.set(client.id, session.userId);
      this.authSessionService.registerSocket(
        session.userId,
        session.sessionId,
        client,
      );
      client.emit('discovery:ready', { userId: session.userId });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Discovery socket rejected: ${message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = this.socketUsers.get(client.id);
    this.socketUsers.delete(client.id);
    if (userId) {
      this.authSessionService.unregisterSocket(userId, client);
    }
  }

  @SubscribeMessage('match:join')
  async handleJoinMatch(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId?: string },
  ) {
    const matchId = payload?.matchId?.trim();
    if (!matchId) return;
    await client.join(`match:${matchId}`);
  }

  @SubscribeMessage('match:leave')
  async handleLeaveMatch(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId?: string },
  ) {
    const matchId = payload?.matchId?.trim();
    if (!matchId) return;
    await client.leave(`match:${matchId}`);
  }

  @SubscribeMessage('match:typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId?: string; isTyping?: boolean },
  ) {
    const userId = this.socketUsers.get(client.id);
    const matchId = payload?.matchId?.trim();
    if (!userId || !matchId) return;
    client.to(`match:${matchId}`).emit('match:typing', {
      matchId,
      userId,
      isTyping: Boolean(payload?.isTyping),
    });
  }

  public emitToUsers(userIds: string[], event: string, payload: unknown) {
    if (!this.server) return;
    for (const userId of userIds) {
      this.server.to(`users:${userId}`).emit(event, payload);
    }
  }

  public emitToMatch(matchId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`match:${matchId}`).emit(event, payload);
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token as unknown;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.replace(/^Bearer\s+/i, '').trim();
    }
    const queryToken = client.handshake.query?.token as unknown;
    if (typeof queryToken === 'string' && queryToken.trim()) {
      return queryToken.replace(/^Bearer\s+/i, '').trim();
    }
    const header = client.handshake.headers?.authorization;
    if (typeof header === 'string' && header.trim()) {
      return header.replace(/^Bearer\s+/i, '').trim();
    }
    return null;
  }
}
