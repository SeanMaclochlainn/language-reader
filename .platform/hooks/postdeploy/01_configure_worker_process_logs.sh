#!/usr/bin/env sh

set -eu

environment_name=$(/opt/elasticbeanstalk/bin/get-config container -k environment_name)
config_path=/opt/aws/amazon-cloudwatch-agent/etc/language-reader-worker-logs.json
log_group_name="/aws/elasticbeanstalk/${environment_name}/var/log/worker.log"

cat <<EOF > "$config_path"
{
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/worker.stdout.log",
            "log_group_name": "$log_group_name",
            "log_stream_name": "stdout-{instance_id}",
            "retention_in_days": 30
          },
          {
            "file_path": "/var/log/worker.stderr.log",
            "log_group_name": "$log_group_name",
            "log_stream_name": "stderr-{instance_id}",
            "retention_in_days": 30
          }
        ]
      }
    }
  }
}
EOF

/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a append-config -m ec2 -s -c "file:${config_path}"
