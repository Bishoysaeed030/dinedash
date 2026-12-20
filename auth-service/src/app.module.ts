import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/AuthDB'),
    JwtModule.register({ secret: process.env.JWT_SECRET || 'replace-this-shared-secret', signOptions: { expiresIn: '8h' } }),
    AuthModule,
  ],
})
export class AppModule {}
