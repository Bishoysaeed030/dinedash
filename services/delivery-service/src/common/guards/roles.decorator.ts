import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/** Declares which JWT roles may call a handler, e.g. @Roles('admin', 'service'). */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
