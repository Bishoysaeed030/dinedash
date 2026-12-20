import { ConflictException, Injectable, UnauthorizedException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../users/user.schema';
import { LoginDto, RegisterDto } from './dto';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectModel(User.name) private users: Model<UserDocument>,
    private jwt: JwtService,
  ) {}


  async onModuleInit() {
    const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) return;
    const existing = await this.users.findOne({ email }).exec();
    if (!existing) {
      const passwordHash = await bcrypt.hash(password, 12);
      await this.users.create({ name: 'DineDash Admin', email, passwordHash, role: 'admin' });
    }
  }

  private token(user: UserDocument) {
    return this.jwt.sign({ sub: String(user._id), name: user.name, email: user.email, role: user.role });
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.users.exists({ email })) throw new ConflictException('Email already registered');
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.users.create({ name: dto.name.trim(), email, passwordHash, role: 'customer' });
    return { accessToken: this.token(user), user: { id: String(user._id), name: user.name, email: user.email, role: user.role } };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ email: dto.email.toLowerCase().trim() }).select('+passwordHash').exec();
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException('Invalid email or password');
    return { accessToken: this.token(user), user: { id: String(user._id), name: user.name, email: user.email, role: user.role } };
  }

  issueServiceToken(serviceName: string) {
    const name = (serviceName || 'internal-service').slice(0, 80);
    return { accessToken: this.jwt.sign({ sub: name, name, email: `${name}@internal.dinedash`, role: 'service' }, { expiresIn: '30d' }) };
  }
}
