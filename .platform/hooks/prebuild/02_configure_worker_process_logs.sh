#!/usr/bin/env sh

set -eu

environment_name=$(/opt/elasticbeanstalk/bin/get-config container -k environment_name)
log_group_name="/aws/elasticbeanstalk/${environment_name}/var/log/worker-1.log"

cat <<EOF > /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.d/language-reader-worker-process-logs.json
{
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/worker-1.log",
            "log_group_name": "$log_group_name",
            "log_stream_name": "stdout-{instance_id}"
          },
          {
            "file_path": "/var/log/worker-1.error.log",
            "log_group_name": "$log_group_name",
            "log_stream_name": "stderr-{instance_id}"
          }
        ]
      }
    }
  }
}
EOF
