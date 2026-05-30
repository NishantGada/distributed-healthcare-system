import { Field, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsString, ValidateNested } from 'class-validator';
import { CostShareInput } from './cost-share.input';
import { LinkedServiceInput } from './linked-service.input';

@InputType()
export class LinkedPlanServiceInput {
  @Field()
  @IsString()
  objectId: string;

  @Field()
  @IsString()
  objectType: string;

  @Field()
  @IsString()
  _org: string;

  @Field(() => LinkedServiceInput)
  @ValidateNested()
  @Type(() => LinkedServiceInput)
  linkedService: LinkedServiceInput;

  @Field(() => CostShareInput)
  @ValidateNested()
  @Type(() => CostShareInput)
  planserviceCostShares: CostShareInput;
}
