.PHONY: env install-dev install-runtime compile-requirements collectstatic lint test fixup commit

PYTHON := python3.13
PIP := $(PYTHON) -m pip
VENV_PYTHON := venv/bin/python
VENV_PIP := venv/bin/python -m pip

export DJANGO_SETTINGS_MODULE=language_reader.site.settings

env:
	@if [ ! -d venv ]; then $(PYTHON) -m venv venv; fi

install-runtime:
	$(PIP) install -r requirements.txt -e .

install-dev: env
	$(VENV_PIP) install -U -r requirements/dev.txt
	$(VENV_PIP) install -e .

compile-requirements:
	venv/bin/pip-compile -U requirements/main.in

collectstatic:
	DJANGO_SETTINGS_MODULE=language_reader.site.settings $(PYTHON) -m django collectstatic --noinput --clear

lint:
	$(VENV_PYTHON) -m isort --check-only .
	$(VENV_PYTHON) -m black --check --preview .
	$(VENV_PYTHON) -m flake8
	$(VENV_PYTHON) -m mypy .

test:
	$(VENV_PYTHON) -m pytest -v

fixup:
	$(VENV_PYTHON) -m autoflake --in-place --remove-all-unused-imports -r .
	$(VENV_PYTHON) -m isort .
	$(VENV_PYTHON) -m black --preview .

commit: fixup lint test
