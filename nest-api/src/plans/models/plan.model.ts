import { Field, ObjectType } from '@nestjs/graphql';
import { CostShare } from './cost-share.model';
import { LinkedPlanService } from './linked-plan-service.model';

@ObjectType()
export class Plan {
  @Field()
  objectId: string;

  @Field()
  objectType: string;

  @Field()
  _org: string;

  @Field()
  planType: string;

  @Field()
  creationDate: string;

  @Field(() => CostShare)
  planCostShares: CostShare;

  @Field(() => [LinkedPlanService])
  linkedPlanServices: LinkedPlanService[];

  // `etag` is exposed as a resolved field (see PlansResolver) — it is computed
  // from the content, not stored, so it is not declared here.
}
