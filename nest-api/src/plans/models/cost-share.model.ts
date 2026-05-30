import { Field, Float, ObjectType } from '@nestjs/graphql';

/** Used for both `planCostShares` and `planserviceCostShares`. */
@ObjectType()
export class CostShare {
  @Field(() => Float)
  deductible: number;

  @Field()
  _org: string;

  @Field(() => Float)
  copay: number;

  @Field()
  objectId: string;

  @Field()
  objectType: string;
}
