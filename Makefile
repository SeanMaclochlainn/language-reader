define stop_session
	tmux list-windows -t $(1) -F "#{window_index}" | \
	while read -r win; do \
	  tmux send-keys -t $(1):"$$win" C-c; \
	  tmux send-keys -t $(1):"$$win" "exit" C-m; \
	done
endef

run:
	tmux new-session -d -s dev
	tmux send-keys -t dev:0 "cd backend && docker compose up && exit" C-m
	tmux new-window -t dev:1
	tmux send-keys -t dev:1 "cd backend && direnv exec . django-admin runserver" C-m
	tmux new-window -t dev:2
	tmux send-keys -t dev:2 "cd frontend && npm run dev && exit" C-m
	tmux new-window -t dev:3
	tmux send-keys -t dev:3 "cd backend && direnv exec . ./etc/run_worker.sh" C-m
	tmux attach -t dev

stop:
	$(call stop_session,dev)

commit:
	cd backend && direnv exec . make commit
	cd frontend && npm run commit

run-e2e:
	cd frontend && npm run build
	cd backend && docker compose up -d --wait
	cd backend && direnv exec . env DEBUG=false DJANGO_SETTINGS_MODULE=language_reader.site.settings_e2e ./etc/run_preflight.sh
	tmux new-session -d -s e2e
	tmux send-keys -t e2e:0 "cd backend && docker compose up && exit" C-m
	tmux new-window -t e2e:1
	tmux send-keys -t e2e:1 "cd backend && direnv exec . env DEBUG=false DJANGO_SETTINGS_MODULE=language_reader.site.settings_e2e django-admin runserver 8000" C-m
	tmux new-window -t e2e:2
	tmux send-keys -t e2e:2 "cd backend && direnv exec . env DEBUG=false DJANGO_SETTINGS_MODULE=language_reader.site.settings_e2e ./etc/run_worker.sh" C-m
	tmux attach -t e2e

stop-e2e:
	$(call stop_session,e2e)
