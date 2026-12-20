import { Body, Controller, Get, Headers, Post, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register') register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post('login') login(@Body() dto: LoginDto) { return this.auth.login(dto); }

  // One-time helper for service-to-service JWTs. Keep SERVICE_API_KEY private.
  @Post('service-token')
  serviceToken(@Headers('x-service-key') key: string, @Body('serviceName') serviceName: string) {
    if (!process.env.SERVICE_API_KEY || key !== process.env.SERVICE_API_KEY) throw new UnauthorizedException('Invalid service key');
    return this.auth.issueServiceToken(serviceName);
  }

  @Get('health') health() { return { status: 'ok', service: 'auth-service' }; }
}
