# ADR 0001: Choose CloudFormation for AWS Infrastructure at the Current Project Stage

- Status: Accepted
- Date: 2026-03-07
- Drafted with: AI assistance

> Note: This ADR was initially drafted with AI assistance and reviewed. It reflects the current intended direction but may not yet capture all final rationale or tradeoffs.

## Context

This project needs a reproducible and auditable way to manage a small amount of AWS infrastructure that sits alongside the application deployment. The immediate need is the background-job broker path in production: ElastiCache/Valkey plus the related security group and subnet group. More AWS resources are likely over time, but the infrastructure surface is still small.

Current project constraints:

- The deployment path already centers on Elastic Beanstalk configuration checked into the repo.
- There is no existing Terraform, CDK, Pulumi, or CloudFormation stack in the repo today.
- The infrastructure scope is AWS-only.
- The project is still in the MVP-to-paid transition, so the main priority is shipping production reliability without creating a large new platform/tooling surface.
- The project needs better auditability and easier recreation than ad hoc AWS console changes or one-off CLI commands.

The decision to make here is which technology should be introduced now for infrastructure definition:

- AWS CloudFormation
- AWS CDK
- Terraform

This decision is being made from a blank slate for the current stage of the project, not by treating the current implementation as a permanent design constraint.

## Decision

Use **AWS CloudFormation** for AWS infrastructure that is not already managed by Elastic Beanstalk application config.

At this stage:

- Use CloudFormation for standalone AWS resources such as ElastiCache/Valkey, security groups, subnet groups, and related supporting infrastructure.
- Keep Elastic Beanstalk application/runtime configuration in the repo where it already lives.
- Do not introduce Terraform yet.
- Do not introduce AWS CDK yet.

## Rationale

CloudFormation is the best fit for the project now because it solves the immediate problem with the smallest additional operational surface.

### Why CloudFormation now

- It is declarative, which makes the intended infrastructure easier to audit than a shell script full of `aws create-*` calls.
- It is AWS-native, which keeps the toolchain small for an AWS-only project.
- It does not require introducing a separate state-management system in the way Terraform does.
- It can be deployed with the AWS CLI that is already being used for operational work in this repo.
- It supports outputs, updates, and drift detection, which is enough to give this project "Terraform light" behavior for the current scale.
- It fits the current scope: a small number of AWS resources, a single account, a single region, and a single production environment.

### Why not AWS CDK now

CDK is a reasonable choice when infrastructure complexity is high enough that the team benefits from a full programming model, reusable constructs, synthesis, and stronger abstraction layers. That is not the current situation.

At this stage, CDK would add:

- a new infrastructure application structure
- a bootstrap requirement
- another runtime/toolchain surface to maintain
- a larger abstraction layer than the current infrastructure scope needs

That would be more upfront complexity than the project gets back from it right now.

### Why not Terraform now

Terraform is a reasonable choice when the project needs a provider-agnostic workflow, a mature module ecosystem across many services/accounts, or cross-cloud support. That is also not the current situation.

At this stage, Terraform would add:

- a new toolchain and workflow
- Terraform state management and the need to decide where that state lives
- provider and module version management
- more infrastructure process than the current AWS-only scope requires

That is a poor trade for the first small step away from ad hoc infrastructure changes.

## Consequences

### Positive

- Infrastructure changes become reviewable in git.
- The intended AWS configuration is easier to inspect than manual console state.
- Recreation is straightforward: deploy the stack again with the same template and parameters.
- Drift can be checked explicitly when needed.
- The project avoids overcommitting to a larger IaC stack before the infrastructure footprint justifies it.

### Negative

- CloudFormation is less ergonomic than Terraform or CDK for some kinds of composition and reuse.
- The infrastructure definitions will be more verbose than CDK.
- If the project later grows into many stacks, environments, or reusable infrastructure components, this choice may become too low-level.
- Elastic Beanstalk application config and CloudFormation-managed AWS resources will still be split across two mechanisms for now.

## What This Means in Practice

For the current broker work:

- Create a small CloudFormation stack for the Valkey replication group, cache subnet group, and cache security group.
- Keep secret values out of git.
- Keep Elastic Beanstalk environment settings and application process configuration in the repo and EB environment config.
- Add thin wrapper scripts if helpful, but treat the CloudFormation template as the source of truth rather than the wrapper scripts.

Suggested repo shape:

- `ops/cloudformation/`
- `ops/scripts/`
- `docs/adr/`

## Revisit Conditions

Revisit this decision if any of the following become true:

- the project starts managing many AWS stacks or environments
- the team wants reusable infrastructure abstractions in application code
- cross-account or cross-cloud infrastructure becomes a real requirement
- Terraform or CDK would materially reduce duplication that CloudFormation is causing

Until then, CloudFormation is the right level of infrastructure definition for this project.

## References

- AWS CloudFormation User Guide: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html
- CloudFormation drift detection: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/detect-drift-stack.html
- AWS CDK Developer Guide: https://docs.aws.amazon.com/cdk/v2/guide/home.html
- Terraform AWS provider docs: https://developer.hashicorp.com/terraform/tutorials/aws-get-started
- Terraform state docs: https://developer.hashicorp.com/terraform/language/state
