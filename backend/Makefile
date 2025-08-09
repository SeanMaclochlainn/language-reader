.PHONY: env

export DJANGO_SETTINGS_MODULE=language_reader.site.settings

env:
	@if [ ! -d venv ]; then python3 -m venv venv; fi

install:
	venv/bin/pip install -U -r requirements/dev.txt
	venv/bin/pip install -e .

lint:
	isort --check-only .
	black --check --preview .
	flake8
	mypy .

test:
	py.test -v

fixup:
	autoflake --in-place --remove-all-unused-imports -r .
	isort .
	black --preview .

rest-schema:
	django-admin spectacular --file ../frontend/openapi.json --format openapi-json --validate
