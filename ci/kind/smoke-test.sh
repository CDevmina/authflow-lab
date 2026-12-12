#!/usr/bin/env bash
# Installs the chart into a kind cluster next to a throwaway Keycloak and checks that it works.
# Used by CI and by hand:  kind create cluster && ./ci/kind/smoke-test.sh
# Needs: docker, kind, kubectl, helm. Builds the image unless SKIP_BUILD=1.
set -euo pipefail
cd "$(dirname "$0")/../.."

CLUSTER="${KIND_CLUSTER:-kind}"
IMAGE="authflow-lab:ci"

echo "--- helm lint"
helm lint charts/authflow-lab -f ci/kind/values-kind.yaml

if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  echo "--- docker build"
  docker build -t "$IMAGE" api
fi
kind load docker-image "$IMAGE" --name "$CLUSTER"

echo "--- keycloak"
kubectl create configmap keycloak-realm --from-file=keycloak/authflow-realm.json \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f ci/kind/keycloak.yaml
kubectl rollout status deploy/keycloak --timeout=300s

echo "--- helm install"
helm upgrade --install authflow charts/authflow-lab -f ci/kind/values-kind.yaml --wait --timeout 5m
kubectl get pods -o wide

echo "--- checks"
kubectl port-forward svc/authflow 18080:80 >/dev/null 2>&1 &
PF=$!
trap 'kill $PF 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -sf localhost:18080/actuator/health/readiness >/dev/null && break; sleep 1; done

check() { # name, expected status, curl args...
  local name=$1 want=$2; shift 2
  local got; got=$(curl -s -o /dev/null -w '%{http_code}' "$@")
  if [[ "$got" == "$want" ]]; then echo "PASS $name ($got)"; else echo "FAIL $name: want $want, got $got"; exit 1; fi
}
check "readiness probe"                 200 localhost:18080/actuator/health/readiness
check "home page is public"             200 localhost:18080/
check "API without token is rejected"   401 localhost:18080/api/me
check "API with a fake token rejected"  401 -H "Authorization: Bearer not.a.jwt" localhost:18080/api/me
check "inspector redirects to login"    302 localhost:18080/tokens
location=$(curl -s -o /dev/null -w '%{redirect_url}' localhost:18080/oauth2/authorization/keycloak)
[[ "$location" == *"code_challenge_method=S256"* ]] && echo "PASS login redirect uses PKCE" \
  || { echo "FAIL login redirect has no PKCE: $location"; exit 1; }
echo "All smoke checks passed."
