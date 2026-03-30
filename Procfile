web: gunicorn --bind :8000 --workers 3 --threads 2 language_reader.site.wsgi:application
worker: sh -c './backend/etc/run_worker.sh >> /var/log/web.stdout.log 2>&1'
