# System Design & Tradeoffs

## Architecture Choice

**Pattern: API-driven orchestration with Helm per store**

The platform uses a simple but effective architecture:
- A **React dashboard** polls a **Node.js/Express API** for store state.
- The API uses **async child processes** (`exec`) to invoke `kubectl` and `helm` commands.
- Each store is deployed as a **Helm release in its own Kubernetes namespace**, providing strong isolation.

### Why this approach?

- **Simplicity**: No custom Kubernetes operators or CRDs needed — just Helm + kubectl.
- **Portability**: Same Helm charts work on Docker Desktop K8s, Kind, Minikube, k3s, or any conformant cluster.
- **Isolation**: Namespace-per-store gives resource isolation, network policy boundaries, and clean teardown via `kubectl delete namespace`.

### Tradeoffs

| Decision | Pro | Con |
|----------|-----|-----|
| Helm per store (no operator) | Simple, portable, no CRD learning curve | No automatic reconciliation; relies on API server for state |
| JSON file for store state | Zero dependencies, easy debugging | Not durable across crashes; no concurrent write safety |
| `exec` for helm/kubectl | Works everywhere, no K8s client library needed | Relies on CLI tools being available on the API server |
| Namespace-per-store | Strong isolation, clean cleanup | Overhead per namespace; many namespaces at scale |

## Idempotency & Failure Handling

### Idempotency

- **Namespace creation**: Checks if namespace exists before creating (`kubectl get namespace`).
- **Helm install**: Checks if release exists; uses `helm upgrade` if it does.
- **Store repo**: `create()` checks for existing store ID before inserting.
- **WooCommerce setup**: `setup.sh` checks `wp core is-installed`, `wp plugin is-active`, and product count before each step.

### Failure handling

- **Provisioning timeout**: 5-minute timeout on all exec commands. If provisioning exceeds this, the store is marked `FAILED` with an error message.
- **MySQL retry loop**: `setup.sh` retries MySQL connection up to 60 times (5-minute window) before giving up with a clear error.
- **Partial failure**: If `helm install` succeeds but readiness polling times out, the store is marked `FAILED`. The Helm release and namespace remain, allowing manual debugging or retry.
- **Delete resilience**: Deletion attempts `helm uninstall` and `kubectl delete namespace` independently — if one fails, the other still runs.

### Recovery after API restart

The API reads store state from `stores.json` on startup. Stores stuck in `PROVISIONING` after a restart will remain in that state — a manual check is required. A future improvement would be to reconcile state against live Kubernetes resources on startup.

## Cleanup Approach

Deleting a store performs in order:
1. `helm uninstall <store-id> -n <store-id>` — removes all Helm-managed resources
2. `kubectl delete namespace <store-id>` — removes the namespace and any remaining resources (PVCs, secrets)
3. `storeRepo.remove(storeId)` — removes from local state

This ensures complete cleanup even if individual resources were manually modified.

## What Changes for Production

| Concern | Local | Production (k3s/VPS) |
|---------|-------|---------------------|
| **Image source** | Local Docker build (`imagePullPolicy: Never`) | Container registry (`imagePullPolicy: Always`) |
| **Storage class** | `hostpath` (Docker Desktop default) | `local-path` (k3s) or cloud PV provisioner |
| **Storage size** | 1Gi | 5Gi+ |
| **Ingress controller** | NGINX Ingress | Traefik (k3s default) |
| **Domain** | `*.localhost` | `*.stores.yourdomain.com` with DNS |
| **TLS** | None | cert-manager + Let's Encrypt |
| **Secrets** | In `values.yaml` (dev only) | Sealed Secrets or external secret manager |
| **Resource quotas** | Disabled | Enabled via `resources.enableQuota: true` |
| **Passwords** | Default (`admin123`, `wppassword`) | Strong passwords via `--set` flags |

All these differences are handled through Helm values files (`values-local.yaml` vs `values-prod.yaml`), with no code changes required.

## Security Posture

### Implemented
- **Secret management**: MySQL credentials stored in K8s Secrets (not hardcoded in deployments)
- **NetworkPolicies**: Deny-by-default with specific allows (WordPress→MySQL, Ingress→WordPress, DNS)
- **ResourceQuota + LimitRange**: Optional per-namespace resource limits
- **Rate limiting**: Per-IP request throttling on the API (30 req/min)
- **Max stores limit**: Hard cap of 10 stores to prevent resource exhaustion

### Recommended for production
- **RBAC**: Create a ServiceAccount for the API server with minimal permissions (create/delete namespaces, helm operations)
- **Non-root containers**: Run WordPress and MySQL as non-root users
- **Sealed Secrets**: Use Bitnami Sealed Secrets for encrypted secret storage in Git
- **Pod Security Standards**: Enforce restricted PSS at namespace level

## Horizontal Scaling Plan

### What scales horizontally
- **Dashboard (React)**: Stateless — any number of replicas behind a load balancer
- **API server**: Stateless (except for `stores.json`) — replace JSON file with a shared database (PostgreSQL/Redis) to scale horizontally
- **Provisioning**: Each provisioning operation is independent — multiple can run concurrently (async exec)

### Stateful constraints
- **MySQL per store**: Each store has its own MySQL — doesn't need horizontal scaling at store level
- **Store state (`stores.json`)**: Currently a file — must migrate to a database for multi-replica API
- **PVCs**: Bound to specific nodes — use ReadWriteMany or cloud storage for multi-node clusters

### Scaling provisioning throughput
- Current: Async `exec` allows concurrent provisioning (limited by cluster resources)
- Future: Use a job queue (Bull/BullMQ with Redis) for ordered, retryable provisioning with backpressure

## Abuse Prevention

| Control | Implementation |
|---------|---------------|
| Rate limiting | Per-IP, 30 requests/minute on API |
| Max stores | Hard cap of 10 stores total |
| Provisioning timeout | 5-minute timeout on helm/kubectl operations |
| Delete guards | Cannot delete stores in PROVISIONING or REQUESTED state |
| Audit trail | Store events logged with timestamps (visible in dashboard activity log) |
| Resource quotas | Optional per-namespace CPU/memory/PVC limits |

## Upgrade & Rollback

### Upgrading a store
```bash
# Update values and upgrade
helm upgrade <store-id> ./store-chart -n <store-id> \
  -f store-chart/values-local.yaml \
  --set store.domain="<store-id>.localhost"
```

### Rolling back
```bash
# View history
helm history <store-id> -n <store-id>

# Rollback to previous revision
helm rollback <store-id> <revision> -n <store-id>
```

Helm maintains release history, allowing safe rollback to any previous revision.
