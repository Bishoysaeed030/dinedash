import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [JwtModule.register({})],
  providers: [RolesGuard],
  exports: [JwtModule, RolesGuard],
})
export class CommonModule {}
