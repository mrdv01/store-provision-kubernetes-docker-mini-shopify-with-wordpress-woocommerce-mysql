# Store Provisioning Platform

A Kubernetes-native store provisioning platform that deploys isolated WooCommerce ecommerce stores on demand. Built with React, Express, Helm, and WordPress+WooCommerce.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌──────────────────────────────┐
│  React Dashboard │────▶│  Express API    │────▶│  Kubernetes Cluster          │
│  (Vite+Tailwind) │     │  (:3001)        │     │                              │
│                  │     │  - CORS         │     │  ┌─ store-abc (namespace) ─┐ │
│  - Store list    │     │  - Rate limit   │     │  │  WordPress + WooCommerce│ │
│  - Create/Delete │     │  - Audit events │     │  │  MySQL + PVC            │ │
│  - Status poll   │     │  - helm/kubectl │     │  │  Ingress → *.localhost  │ │
│  - Activity log  │     │                 │     │  └─────────────────────────┘ │
└─────────────────┘     └─────────────────┘     └──────────────────────────────┘
```

**Each store gets:**
- Dedicated Kubernetes namespace
- MySQL deployment with persistent storage (PVC)
- WordPress + WooCommerce (custom Docker image with WP-CLI auto-setup)
- Ingress rule for `{store-id}.localhost`
- NetworkPolicies (deny-by-default)
- Optional ResourceQuota + LimitRange

## Prerequisites

- Docker Desktop with Kubernetes enabled (or Kind/Minikube)
- Helm 3
- kubectl
- Node.js 18+
- NGINX Ingress Controller

### Install NGINX Ingress (if not installed)

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.2/deploy/static/provider/cloud/deploy.yaml
```

## Local Setup

### 1. Build the custom WordPress image

```bash
cd custom-wordpress
docker build -t wordpress-woo:v5 .
```

### 2. Start the backend

```bash
cd backend
npm install
npm start
```

The API runs on `http://localhost:3001`.

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

The dashboard opens at `http://localhost:5173`.

### 4. Create a store

1. Open the dashboard at `http://localhost:5173`
2. Click **"+ Create Store"**
3. Select **WooCommerce**
4. Wait for the status to change from `PROVISIONING` → `READY` (3-5 minutes, WooCommerce + Storefront theme are auto-installed)
5. Click the store URL to open the storefront

### 5. Place an order (Definition of Done)

1. Open the store URL (e.g., `http://store-abc123.localhost`)
2. Browse the **Shop** page — sample products are pre-loaded
3. Add a product to cart
4. Proceed to **Checkout**
5. Fill in billing details and select **Cash on Delivery**
6. Place the order
7. Verify the order in **WP Admin** → WooCommerce → Orders (`http://store-abc123.localhost/wp-admin`, user: `admin`, password: `admin123`)

### 6. Delete a store

Click the **Delete** button on the store card. This removes:
- Helm release
- Namespace (and all resources within it: pods, PVCs, secrets, ingress)

## VPS / Production Setup (k3s)

### 1. Install k3s

```bash
curl -sfL https://get.k3s.io | sh -
```

### 2. Push the custom image to a registry

```bash
docker tag wordpress-woo:v5 your-registry/wordpress-woo:v5
docker push your-registry/wordpress-woo:v5
```

### 3. Deploy with production values

```bash
helm install <store-name> ./store-chart \
  -f store-chart/values-prod.yaml \
  --set store.domain="<store-name>.yourdomain.com" \
  --set mysql.password="<strong-password>" \
  --set mysql.rootPassword="<strong-root-password>"
```

### Key differences via Helm values (local vs prod)

| Setting | Local (`values-local.yaml`) | Prod (`values-prod.yaml`) |
|---------|---------------------------|--------------------------|
| `wordpress.image` | `wordpress-woo:v5` | `your-registry/wordpress-woo:v5` |
| `wordpress.imagePullPolicy` | `Never` | `Always` |
| `mysql.storageClass` | `""` (default/hostpath) | `local-path` |
| `mysql.storage` | `1Gi` | `5Gi` |
| `ingress.className` | `nginx` | `traefik` |
| `resources.enableQuota` | `false` | `true` |

### DNS Setup (Production)

Configure a wildcard DNS record:
```
*.stores.yourdomain.com → VPS IP
```

### TLS (optional)

Install cert-manager and configure a ClusterIssuer for Let's Encrypt. Add annotation to ingress:
```yaml
ingress:
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
```

## Project Structure

```
nalanda/
├── frontend/              # React dashboard (Vite + Tailwind)
│   └── src/
│       ├── App.tsx
│       ├── api.ts
│       ├── types.ts
│       └── components/
├── backend/               # Express API server
│   └── src/
│       ├── server.ts      # CORS, rate limiting, health check
│       ├── types.ts
│       ├── routes/stores.ts
│       └── services/
│           ├── provisioner.ts  # Async helm/kubectl orchestration
│           └── storeRepo.ts    # JSON file store with audit events
├── store-chart/           # Helm chart for per-store deployment
│   ├── Chart.yaml
│   ├── values.yaml
│   ├── values-local.yaml
│   ├── values-prod.yaml
│   └── templates/
│       ├── mysql-deployment.yaml
│       ├── mysql-pvc.yaml
│       ├── mysql-secret.yaml
│       ├── mysql-service.yaml
│       ├── wordpress-deployment.yaml
│       ├── wordpress-ingress.yaml
│       ├── wordpress-service.yaml
│       ├── resource-quota.yaml
│       └── network-policy.yaml
├── custom-wordpress/      # Custom Docker image
│   ├── Dockerfile
│   └── setup.sh           # WP-CLI auto-setup (WooCommerce + products)
└── SYSTEM_DESIGN.md       # Architecture & tradeoffs
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/stores` | List all stores |
| `POST` | `/stores` | Create a new store (`{ "type": "woocommerce" }`) |
| `GET` | `/stores/:id` | Get store details |
| `DELETE` | `/stores/:id` | Delete a store |
| `GET` | `/health` | API health check |
