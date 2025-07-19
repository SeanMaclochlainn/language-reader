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

run:
	tmux new-session -d -s dev
	tmux send-keys -t dev:0 "docker compose up && exit" C-m
	tmux new-window -t dev:1
	tmux send-keys -t dev:1 "direnv exec . django-admin runserver" C-m
	tmux new-window -t dev:2
	tmux send-keys -t dev:2 "cd ../frontend && npm run dev && exit" C-m
	tmux new-window -t dev:3
	tmux send-keys -t dev:3 "direnv exec . ./etc/run_worker.sh" C-m
	tmux attach -t dev

stop:
	tmux list-windows -t dev -F "#{window_index}" | \
	while read -r win; do \
	  tmux send-keys -t dev:"$$win" C-c; \
	  tmux send-keys -t dev:"$$win" "exit" C-m; \
	done
