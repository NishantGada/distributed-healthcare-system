import { createHash } from 'crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { stableStringify } from '../common/stable-stringify';
import { CreatePlanInput } from './dto/create-plan.input';

type PlanData = Record<string, any>;

@Injectable()
export class PlansService {
  private readonly logger = new Logger(PlansService.name);

  constructor(
    private readonly redis: RedisService,
    private readonly rabbit: RabbitmqService,
  ) {}

  /** Content fingerprint used for optimistic concurrency (the GraphQL ETag). */
  etag(data: PlanData): string {
    return createHash('md5').update(stableStringify(data)).digest('hex');
  }

  async get(objectId: string): Promise<PlanData> {
    const raw = await this.redis.get(objectId);
    if (!raw) {
      throw new NotFoundException('Not found');
    }
    return JSON.parse(raw);
  }

  async create(input: CreatePlanInput): Promise<PlanData> {
    const plan: PlanData = { ...input };

    if (await this.redis.exists(plan.objectId)) {
      throw new ConflictException('Plan already exists');
    }

    await this.storeIndividualObjects(plan);
    this.rabbit.publish('CREATE', plan);
    return plan;
  }

  async patch(
    objectId: string,
    patch: PlanData,
    ifMatch?: string,
  ): Promise<PlanData> {
    const raw = await this.redis.get(objectId);
    if (!raw) {
      throw new NotFoundException('Resource not found');
    }

    const existing: PlanData = JSON.parse(raw);

    if (ifMatch && ifMatch !== this.etag(existing)) {
      throw new PreconditionFailedException(
        'ETag mismatch - resource has been modified',
      );
    }

    // Shallow top-level merge — mirrors the Python PATCH ({**existing, **patch}).
    const merged: PlanData = { ...existing, ...patch };

    await this.deleteIndividualObjects(existing);
    await this.storeIndividualObjects(merged);
    this.rabbit.publish('UPDATE', merged);
    return merged;
  }

  async delete(objectId: string, ifMatch?: string): Promise<boolean> {
    const raw = await this.redis.get(objectId);
    if (!raw) {
      throw new NotFoundException('Not found');
    }

    const plan: PlanData = JSON.parse(raw);

    if (ifMatch && ifMatch !== this.etag(plan)) {
      throw new PreconditionFailedException(
        'ETag mismatch - resource has been modified',
      );
    }

    await this.deleteIndividualObjects(plan);
    this.rabbit.publish('DELETE', { objectId });
    return true;
  }

  /** Store each nested object under its own Redis key (mirrors app.py). */
  private async storeIndividualObjects(plan: PlanData): Promise<void> {
    await this.redis.set(plan.objectId, JSON.stringify(plan));
    await this.redis.set(
      plan.planCostShares.objectId,
      JSON.stringify(plan.planCostShares),
    );

    for (const service of plan.linkedPlanServices ?? []) {
      await this.redis.set(service.objectId, JSON.stringify(service));
      await this.redis.set(
        service.linkedService.objectId,
        JSON.stringify(service.linkedService),
      );
      await this.redis.set(
        service.planserviceCostShares.objectId,
        JSON.stringify(service.planserviceCostShares),
      );
    }
    this.logger.log(`Stored individual objects for plan: ${plan.objectId}`);
  }

  /** Delete every Redis key belonging to a plan (mirrors app.py). */
  private async deleteIndividualObjects(plan: PlanData): Promise<void> {
    await this.redis.del(plan.objectId);
    await this.redis.del(plan.planCostShares.objectId);

    for (const service of plan.linkedPlanServices ?? []) {
      await this.redis.del(service.objectId);
      await this.redis.del(service.linkedService.objectId);
      await this.redis.del(service.planserviceCostShares.objectId);
    }
    this.logger.log(`Deleted individual objects for plan: ${plan.objectId}`);
  }
}
