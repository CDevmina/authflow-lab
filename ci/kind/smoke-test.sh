#!/usr/bin/env bash
# Installs the API chart into a kind cluster and checks that it starts and turns away bad tokens.
# Used by CI and by hand:  kind create cluster && ./ci/kind/smoke-test.sh
# Needs: docker, kind, kubectl, helm. Builds the image unless SKIP_BUILD=1.
set -euo pipefail
cd "$(dirname "$0")/../.."

CLUSTER="${KIND_CLUSTER:-kind}"
IMAGE="gatehouse-api:ci"

echo "--- helm lint"
helm lint charts/gatehouse-api -f ci/kind/values-kind.yaml

if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  echo "--- docker build"
  docker build -t "$IMAGE" api
fi
kind load docker-image "$IMAGE" --name "$CLUSTER"

echo "--- helm install"
helm upgrade --install gatehouse charts/gatehouse-api -f ci/kind/values-kind.yaml --wait --timeout 5m
kubectl get pods -o wide

echo "--- checks"
kubectl port-forward svc/gatehouse 18080:80 >/dev/null 2>&1 &
PF=$!
trap 'kill $PF 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -sf localhost:18080/actuator/health/readiness >/dev/null && break; sleep 1; done

check() { # name, expected status, curl args...
  local name=$1 want=$2; shift 2
  local got; got=$(curl -s -o /dev/null -w '%{http_code}' "$@")
  if [[ "$got" == "$want" ]]; then echo "PASS $name ($got)"; else echo "FAIL $name: want $want, got $got"; exit 1; fi
}
check "readiness probe"                 200 localhost:18080/actuator/health/readiness
check "service index is public"         200 localhost:18080/
check "API without token is rejected"   401 localhost:18080/api/me
check "API with a fake token rejected"  401 -H "Authorization: Bearer not.a.jwt" localhost:18080/api/me
check "admin report without token"      401 localhost:18080/api/admin/report
echo "All smoke checks passed."
