import { Field, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsArray, IsString, ValidateNested } from 'class-validator';
import { CostShareInput } from './cost-share.input';
import { LinkedPlanServiceInput } from './linked-plan-service.input';

@InputType()
export class CreatePlanInput {
  @Field()
  @IsString()
  objectId: string;

  @Field()
  @IsString()
  objectType: string;

  @Field()
  @IsString()
  _org: string;

  @Field()
  @IsString()
  planType: string;

  @Field()
  @IsString()
  creationDate: string;

  @Field(() => CostShareInput)
  @ValidateNested()
  @Type(() => CostShareInput)
  planCostShares: CostShareInput;

  @Field(() => [LinkedPlanServiceInput])
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LinkedPlanServiceInput)
  linkedPlanServices: LinkedPlanServiceInput[];
}
