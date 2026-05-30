import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GqlExecutionContext } from '@nestjs/graphql';
import { OAuth2Client } from 'google-auth-library';

/**
 * Verifies a Google-issued OAuth 2.0 / OIDC ID token from the
 * `Authorization: Bearer <token>` header. Mirrors the Python `require_oauth`
 * decorator, but delegates signature/issuer/expiry checks to the official
 * google-auth-library (which also handles JWKS key rotation automatically).
 *
 * Set AUTH_DISABLED=true to bypass auth for local development / testing.
 */
@Injectable()
export class GqlAuthGuard implements CanActivate {
  private readonly logger = new Logger(GqlAuthGuard.name);
  private readonly client: OAuth2Client;
  private readonly clientId?: string;
  private readonly disabled: boolean;

  constructor(config: ConfigService) {
    this.clientId = config.get<string>('GOOGLE_OAUTH_CLIENT_ID');
    this.disabled =
      config.get<string>('AUTH_DISABLED', 'false') === 'true';
    this.client = new OAuth2Client(this.clientId);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.disabled) {
      return true;
    }

    const ctx = GqlExecutionContext.create(context);
    const req = ctx.getContext().req;
    const header: string | undefined = req?.headers?.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid Authorization header',
      );
    }

    const token = header.slice('Bearer '.length);
    try {
      const ticket = await this.client.verifyIdToken({
        idToken: token,
        audience: this.clientId, // verifies the `aud` claim
      });
      req.user = ticket.getPayload();
      return true;
    } catch (e) {
      throw new UnauthorizedException(`Invalid token: ${(e as Error).message}`);
    }
  }
}
