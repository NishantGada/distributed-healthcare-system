import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class LinkedService {
  @Field()
  _org: string;

  @Field()
  objectId: string;

  @Field()
  objectType: string;

  @Field()
  name: string;
}
