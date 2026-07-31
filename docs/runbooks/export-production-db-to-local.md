# Export Production DB To Local

Use this runbook to copy the production RDS Postgres database through the
Elastic Beanstalk instance and restore it into local Docker Postgres.

## Environment

- AWS profile: `AdministratorAccess-475822812687`
- Region: `eu-west-1`
- Elastic Beanstalk environment: `language-reader-backend-prod`
- Production DB: private RDS Postgres, reachable from inside the EB VPC
- Local DB: Docker Postgres from `backend/docker-compose.yml`
- SSH key: `~/.ssh/aws-eb`

## 1. Connect

Enable the `aws-eb` key and restrict SSH to the current public IP address. Run
this from the repository root.

```bash
ops/update-eb-ssh-cidr.sh
```

Resolve one instance, print its ID for the later copy step, and connect to that
same instance.

```bash
export AWS_PROFILE=AdministratorAccess-475822812687 && INSTANCE_ID=$(aws elasticbeanstalk describe-environment-resources --region eu-west-1 --environment-name language-reader-backend-prod | jq -r '.EnvironmentResources.Instances[0].Id') && printf 'INSTANCE_ID=%s\n' "$INSTANCE_ID" && eb ssh language-reader-backend-prod --region eu-west-1 --instance "$INSTANCE_ID"
```

## 2. Load The Running Django DB Environment

Run this inside the EB SSH session. It copies the DB environment from the
running `web.service` process.

```bash
WEB_PID=$(sudo systemctl show -p MainPID --value web.service) && eval "$(sudo python3 -c 'import shlex, sys; from pathlib import Path; lines = []; [lines.append("export " + item.split(b"=", 1)[0].decode() + "=" + shlex.quote(item.split(b"=", 1)[1].decode())) for item in Path("/proc/" + sys.argv[1] + "/environ").read_bytes().split(b"\0") if item]; print("\n".join(lines))' "$WEB_PID")" && export HOME=/home/ec2-user PGSSLMODE=require PGPASSWORD="$DB_PASSWORD"
```

Check that the required DB environment variables are set without printing their
values.

```bash
for name in DB_HOST DB_USER DB_NAME DB_PASSWORD; do if printenv "$name" | grep -q .; then printf '%s=set\n' "$name"; else printf '%s=missing\n' "$name"; fi; done
```

## 3. Ensure A Compatible `pg_dump`

```bash
sudo dnf install -y postgresql17 && hash -r && pg_dump --version
```

Continue only when `pg_dump --version` reports `17.x` or newer.

## 4. Create The Dump On EB

```bash
pg_dump --format=custom --no-owner --no-acl --host="$DB_HOST" --port="${DB_PORT:-5432}" --username="$DB_USER" --dbname="$DB_NAME" --file="/tmp/language-reader-prod.dump"
```

Verify the file exists.

```bash
ls -lh /tmp/language-reader-prod.dump
```

## 5. Copy The Dump Locally

Exit the EB shell. The environment keeps port 22 available only to the public
`/32` address configured in step 1.

```bash
exit
```

Copy the dump from the same instance to the local machine outside the repository.

```bash
PUBLIC_DNS=$(aws ec2 describe-instances --region eu-west-1 --instance-ids "$INSTANCE_ID" | jq -r '.Reservations[0].Instances[0].PublicDnsName') && scp -i ~/.ssh/aws-eb "ec2-user@$PUBLIC_DNS:/tmp/language-reader-prod.dump" "$HOME/language-reader-prod.dump"
```

Verify the local file.

```bash
ls -lh "$HOME/language-reader-prod.dump"
```

## 6. Restore Into Local Docker Postgres

Run this from the repository root with Docker Postgres already running. This
overwrites the current local `language_reader` database contents.

```bash
cd backend && docker compose exec -T postgres pg_restore --clean --if-exists --no-owner --no-acl --username=seanadmin --dbname=language_reader < "$HOME/language-reader-prod.dump"
```
