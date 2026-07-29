FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app/backend

RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 make \
    && rm -rf /var/lib/apt/lists/*

COPY requirements /app/backend/requirements
COPY requirements.txt /app/backend/requirements.txt
COPY pyproject.toml /app/backend/pyproject.toml
COPY setup.py /app/backend/setup.py

RUN pip install --no-cache-dir -r requirements/dev.txt

COPY . /app/backend

RUN pip install --no-cache-dir -e .
