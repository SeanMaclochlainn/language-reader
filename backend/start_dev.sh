#!/usr/bin/env bash
tmux new-session -d -s dev
tmux send-keys -t dev:0 "docker compose up && exit" C-m
tmux new-window -t dev:1
tmux send-keys -t dev:1 "direnv exec . django-admin runserver" C-m
tmux new-window -t dev:2
tmux send-keys -t dev:2 "cd ../frontend && npm run dev && exit" C-m
tmux attach -t dev
