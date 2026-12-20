import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class UppercaseCodePipe implements PipeTransform<unknown, unknown> {
  transform(value: unknown, _metadata: ArgumentMetadata): unknown {
    if (!value) return value;
    if (typeof value === 'object' && 'code' in value) {
      const dto = value as Record<string, unknown>;
      if (typeof dto.code === 'string')
        return { ...dto, code: dto.code.trim().toUpperCase() };
    }
    return typeof value === 'string' ? value.trim().toUpperCase() : value;
  }
}
