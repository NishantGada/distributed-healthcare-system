import { Field, InputType } from '@nestjs/graphql';
import { IsString } from 'class-validator';

@InputType()
export class LinkedServiceInput {
  @Field()
  @IsString()
  _org: string;

  @Field()
  @IsString()
  objectId: string;

  @Field()
  @IsString()
  objectType: string;

  @Field()
  @IsString()
  name: string;
}
