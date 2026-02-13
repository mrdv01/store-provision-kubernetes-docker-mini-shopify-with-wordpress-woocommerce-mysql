import { Router, Request, Response } from "express";
import { v4 as uuid } from "uuid";
import { storeRepo } from "../services/storeRepo";
import { provisionStore, deleteStoreResources } from "../services/provisioner";
import { StoreType } from "../types";

const router = Router();

// Max stores limit (abuse prevention)
const MAX_STORES = 10;

// Track in-flight provisioning (concurrency control)
const provisioningInProgress = new Set<string>();

// GET /stores — list all stores
router.get("/", (_req: Request, res: Response) => {
  res.json(storeRepo.getAll());
});

// GET /stores/:id — get a single store
router.get("/:id", (req: Request, res: Response) => {
  const store = storeRepo.getById(req.params.id);
  if (!store) {
    res.status(404).json({ error: "Store not found" });
    return;
  }
  res.json(store);
});

// POST /stores — create a new store
router.post("/", async (req: Request, res: Response) => {
  // Rate limiting: max stores
  const currentCount = storeRepo.count();
  if (currentCount >= MAX_STORES) {
    res.status(429).json({
      error: `Maximum store limit reached (${MAX_STORES}). Delete existing stores before creating new ones.`
    });
    return;
  }

  // Validate store type (defaults to woocommerce)
  const type: StoreType = req.body?.type === "medusa" ? "medusa" : "woocommerce";

  if (type === "medusa") {
    res.status(501).json({
      error: "MedusaJS stores are not yet implemented. Coming in a future release."
    });
    return;
  }

  const id = `store-${uuid().slice(0, 6)}`;
  const domain = `${id}.localhost`;

  storeRepo.create({
    id,
    type,
    status: "REQUESTED",
    domain,
    createdAt: new Date().toISOString(),
    events: [{ timestamp: new Date().toISOString(), message: "Store creation requested" }]
  });

  // Fire-and-forget async provisioning (non-blocking)
  provisioningInProgress.add(id);
  provisionStore(id, domain).finally(() => {
    provisioningInProgress.delete(id);
  });

  res.status(201).json(storeRepo.getById(id));
});

// DELETE /stores/:id — delete a store
router.delete("/:id", async (req: Request, res: Response) => {
  const store = storeRepo.getById(req.params.id);
  if (!store) {
    res.status(404).json({ error: "Store not found" });
    return;
  }

  if (store.status === "DELETING") {
    res.status(409).json({ error: "Store is already being deleted" });
    return;
  }

  if (store.status === "PROVISIONING" || store.status === "REQUESTED") {
    res.status(409).json({ error: "Cannot delete a store that is still provisioning" });
    return;
  }

  // Fire-and-forget async deletion
  deleteStoreResources(req.params.id);

  res.status(202).json({ status: "deleting" });
});

export default router;
