# Live Debugging Runbook

Use this runbook for read-only inspection of the live application.

## Environment

- AWS profile: `AdministratorAccess-475822812687`
- Region: `eu-west-1`
- Elastic Beanstalk application: `language-reader-app`
- Elastic Beanstalk environment: `language-reader-backend-prod`
- Django settings module: `language_reader.site.settings`

## Rules for LLM Agents

- Treat the session as read-only unless live data changes are explicitly
  requested. Do not run migrations, fixture sync, deploys, data edits, or
  destructive commands.
- Do not print full environment variables, secrets, cookies, HAR authorization
  headers, or database passwords.
- Production RDS is reachable from inside the VPC. Use the EB instance for
  database inspection rather than connecting from a local shell.

## Connect

Enable the `aws-eb` key and restrict SSH to the current public IP address. Run
this from the repository root.

```bash
ops/update-eb-ssh-cidr.sh
```

```bash
AWS_PROFILE=AdministratorAccess-475822812687 eb ssh language-reader-backend-prod --region eu-west-1
```

## Load The Running App Environment

Run this inside the EB SSH session. It copies the environment from the running
`web.service` process, enters the deployed backend, activates the virtualenv, and
opens a Django shell.

```bash
WEB_PID=$(sudo systemctl show -p MainPID --value web.service) && eval "$(sudo python3 -c 'import shlex, sys; from pathlib import Path; lines = []; [lines.append("export " + item.split(b"=", 1)[0].decode() + "=" + shlex.quote(item.split(b"=", 1)[1].decode())) for item in Path("/proc/" + sys.argv[1] + "/environ").read_bytes().split(b"\0") if item]; print("\n".join(lines))' "$WEB_PID")" && export HOME=/home/ec2-user PGSSLMODE=require && cd /var/app/current/backend && source /var/app/venv/*/bin/activate && django-admin shell
```
