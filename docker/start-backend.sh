#!/usr/bin/env bash
#
# Starts the three backend apps in dependency order (discovery -> service -> gateway)
# and keeps them running. Each app's log lines are prefixed with its name.
# If any app exits, the others are stopped and the container exits too, so a crash
# shows up in `docker compose ps` instead of leaving a half-working backend.

set -uo pipefail

pids=()

# Stop in reverse start order, one at a time, so the gateway and the service can
# deregister from the discovery server before it goes away.
stop_all() {
    local i
    for ((i = ${#pids[@]} - 1; i >= 0; i--)); do
        kill -TERM "${pids[i]}" 2>/dev/null && wait "${pids[i]}" 2>/dev/null
    done
}
trap 'echo "[backend] stopping"; stop_all; echo "[backend] stopped"; exit 0' TERM INT

# start <name> <health url>
start() {
    local name=$1 health=$2
    echo "[backend] starting $name"
    java -jar "/app/$name.jar" > >(sed -u "s/^/[$name] /") 2>&1 &
    local pid=$!
    pids+=("$pid")

    # Wait up to 3 minutes for it to answer before starting the next app.
    for _ in $(seq 1 180); do
        if ! kill -0 "$pid" 2>/dev/null; then
            echo "[backend] $name exited during startup"
            stop_all
            exit 1
        fi
        if curl -fs "$health" > /dev/null; then
            echo "[backend] $name is up"
            return
        fi
        sleep 1
    done
    echo "[backend] $name did not become healthy in time"
    stop_all
    exit 1
}

start discovery-server http://localhost:8761/
start marketplace-service http://localhost:8081/api/system/health
start marketplace-gateway http://localhost:8080/api/health
echo "[backend] all services running"

wait -n "${pids[@]}"
code=$?
echo "[backend] a service exited (code $code); stopping the rest"
stop_all
exit "$code"
