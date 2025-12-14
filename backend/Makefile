.PHONY: env

export DJANGO_SETTINGS_MODULE=language_reader.site.settings

env:
	@if [ ! -d venv ]; then python3.13 -m venv venv; fi

install: env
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

commit: fixup lint test
