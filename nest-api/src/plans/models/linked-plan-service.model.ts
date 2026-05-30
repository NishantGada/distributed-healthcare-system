import { Field, ObjectType } from '@nestjs/graphql';
import { CostShare } from './cost-share.model';
import { LinkedService } from './linked-service.model';

@ObjectType()
export class LinkedPlanService {
  @Field()
  objectId: string;

  @Field()
  objectType: string;

  @Field()
  _org: string;

  @Field(() => LinkedService)
  linkedService: LinkedService;

  @Field(() => CostShare)
  planserviceCostShares: CostShare;
}
