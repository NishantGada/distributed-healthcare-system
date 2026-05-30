import { Module } from '@nestjs/common';
import { RedisModule } from '../redis/redis.module';
import { RabbitmqModule } from '../rabbitmq/rabbitmq.module';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { PlansResolver } from './plans.resolver';
import { PlansService } from './plans.service';

@Module({
  imports: [RedisModule, RabbitmqModule],
  providers: [PlansResolver, PlansService, GqlAuthGuard],
})
export class PlansModule {}
