import { Field, Float, InputType } from '@nestjs/graphql';
import { IsNumber, IsString } from 'class-validator';

@InputType()
export class CostShareInput {
  @Field(() => Float)
  @IsNumber()
  deductible: number;

  @Field()
  @IsString()
  _org: string;

  @Field(() => Float)
  @IsNumber()
  copay: number;

  @Field()
  @IsString()
  objectId: string;

  @Field()
  @IsString()
  objectType: string;
}
