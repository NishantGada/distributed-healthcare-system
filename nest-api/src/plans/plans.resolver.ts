import { UseGuards } from '@nestjs/common';
import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { GraphQLJSONObject } from 'graphql-type-json';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CreatePlanInput } from './dto/create-plan.input';
import { Plan } from './models/plan.model';
import { PlansService } from './plans.service';

@Resolver(() => Plan)
@UseGuards(GqlAuthGuard)
export class PlansResolver {
  constructor(private readonly plans: PlansService) {}

  @Query(() => Plan, { name: 'plan' })
  getPlan(@Args('objectId') objectId: string): Promise<Plan> {
    return this.plans.get(objectId) as Promise<Plan>;
  }

  @Mutation(() => Plan)
  createPlan(@Args('input') input: CreatePlanInput): Promise<Plan> {
    return this.plans.create(input) as Promise<Plan>;
  }

  @Mutation(() => Plan)
  patchPlan(
    @Args('objectId') objectId: string,
    @Args('patch', { type: () => GraphQLJSONObject }) patch: Record<string, any>,
    @Args('ifMatch', { nullable: true }) ifMatch?: string,
  ): Promise<Plan> {
    return this.plans.patch(objectId, patch, ifMatch) as Promise<Plan>;
  }

  @Mutation(() => Boolean)
  deletePlan(
    @Args('objectId') objectId: string,
    @Args('ifMatch', { nullable: true }) ifMatch?: string,
  ): Promise<boolean> {
    return this.plans.delete(objectId, ifMatch);
  }

  /** Computed content fingerprint — the client sends it back as `ifMatch`. */
  @ResolveField(() => String)
  etag(@Parent() plan: Plan): string {
    return this.plans.etag(plan);
  }
}
