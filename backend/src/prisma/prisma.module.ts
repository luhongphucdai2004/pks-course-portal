import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/**
 * @Global: module hạ tầng mà mọi module nghiệp vụ đều cần,
 * nên chỉ import một lần ở AppModule là dùng được PrismaService ở mọi nơi.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
