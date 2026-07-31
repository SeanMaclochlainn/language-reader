#!/usr/bin/env bash
set -euo pipefail

export AWS_PROFILE=${AWS_PROFILE:-AdministratorAccess-475822812687}
ssh_cidr=$(curl --fail --silent --show-error https://checkip.amazonaws.com | python3 -c 'import ipaddress, sys; address = ipaddress.ip_address(sys.stdin.read().strip()); assert address.version == 4; print(f"{address}/32")')

aws elasticbeanstalk update-environment --region eu-west-1 --environment-name language-reader-backend-prod --option-settings "[{\"Namespace\":\"aws:autoscaling:launchconfiguration\",\"OptionName\":\"EC2KeyName\",\"Value\":\"aws-eb\"},{\"Namespace\":\"aws:autoscaling:launchconfiguration\",\"OptionName\":\"SSHSourceRestriction\",\"Value\":\"tcp,22,22,$ssh_cidr\"}]" >/dev/null
aws elasticbeanstalk wait environment-updated --region eu-west-1 --environment-names language-reader-backend-prod
printf 'SSH enabled for %s\n' "$ssh_cidr"
