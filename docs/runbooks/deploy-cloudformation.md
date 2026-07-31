# Deploy CloudFormation Changes

Use this runbook to deploy changes from `ops/cloudformation` to the existing
production stacks. Run all commands from the repository root.

## Stack Map

| Stack | Template |
| --- | --- |
| `language-reader-prod-application-network` | `ops/cloudformation/application-network.yaml` |
| `language-reader-prod-app-secrets` | `ops/cloudformation/app-secrets.yaml` |
| `language-reader-prod-certificate` | `ops/cloudformation/acm-certificate.yaml` |
| `language-reader-prod-db` | `ops/cloudformation/rds-postgres.yaml` |
| `language-reader-prod-broker` | `ops/cloudformation/valkey-broker.yaml` |
| `language-reader-prod-eb-instance-profile` | `ops/cloudformation/eb-instance-profile.yaml` |

## Deploy an Existing Stack

CloudFormation retains the existing value of any parameter that the update
command does not specify.

Application network:

```bash
aws cloudformation deploy --profile AdministratorAccess-475822812687 --region eu-west-1 --stack-name language-reader-prod-application-network --template-file ops/cloudformation/application-network.yaml --no-fail-on-empty-changeset
```

Application secrets:

```bash
aws cloudformation deploy --profile AdministratorAccess-475822812687 --region eu-west-1 --stack-name language-reader-prod-app-secrets --template-file ops/cloudformation/app-secrets.yaml --no-fail-on-empty-changeset
```

ACM certificate:

```bash
aws cloudformation deploy --profile AdministratorAccess-475822812687 --region eu-west-1 --stack-name language-reader-prod-certificate --template-file ops/cloudformation/acm-certificate.yaml --no-fail-on-empty-changeset
```

PostgreSQL database:

```bash
aws cloudformation deploy --profile AdministratorAccess-475822812687 --region eu-west-1 --stack-name language-reader-prod-db --template-file ops/cloudformation/rds-postgres.yaml --no-fail-on-empty-changeset
```

Valkey broker:

```bash
aws cloudformation deploy --profile AdministratorAccess-475822812687 --region eu-west-1 --stack-name language-reader-prod-broker --template-file ops/cloudformation/valkey-broker.yaml --no-fail-on-empty-changeset
```

Elastic Beanstalk instance profile:

```bash
aws cloudformation deploy --profile AdministratorAccess-475822812687 --region eu-west-1 --stack-name language-reader-prod-eb-instance-profile --template-file ops/cloudformation/eb-instance-profile.yaml --capabilities CAPABILITY_NAMED_IAM --no-fail-on-empty-changeset
```

## Deployment Order

When one change affects multiple stacks, use this order:

1. Deploy the application network before a database or broker change that uses
   its security group.
2. Deploy the database, broker, and application secrets before an instance
   profile change that uses their secret ARNs.
3. Deploy the certificate before an Elastic Beanstalk configuration change that
   uses its ARN.

Stacks without a dependency can be deployed independently.
