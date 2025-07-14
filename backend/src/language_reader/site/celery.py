import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "language_reader.site.settings")

app = Celery("language_reader")

app.config_from_object("django.conf:settings", namespace="CELERY")

app.autodiscover_tasks()
