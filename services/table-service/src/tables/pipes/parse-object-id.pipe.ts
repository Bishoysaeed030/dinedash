import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

/**
 * Turns a route parameter into a checked MongoDB id.
 *
 * Without this, a request like /drivers/abc reaches Mongoose, which throws a
 * CastError and comes back as a 500. With it, the client gets a clear 400.
 */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string, metadata: ArgumentMetadata): string {
    if (!isValidObjectId(value)) {
      throw new BadRequestException(
        `${metadata.data || 'id'} is not a valid id`,
      );
    }
    return value;
  }
}
