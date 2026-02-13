import { exec } from "child_process";
import { storeRepo } from "./storeRepo";

function execAsync(cmd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    exec(cmd, { timeout: 300000 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`${error.message}\nstderr: ${stderr}`));
        return;
      }
      resolve(stdout);
    });
  });
}

async function waitForReady(storeId: string, timeoutMs: number = 300000): Promise<void> {
  const start = Date.now();
  const checkInterval = 10000; // 10 seconds

  while (Date.now() - start < timeoutMs) {
    try {
      const result = await execAsync(
        `kubectl get pods -n ${storeId} -l app=wordpress -o jsonpath="{.items[0].status.containerStatuses[0].ready}"`
      );
      if (result.trim().replace(/"/g, "") === "true") {
        console.log(`[${storeId}] WordPress pod is ready`);
        return;
      }
    } catch {
      // Pod might not exist yet, keep waiting
    }
    console.log(`[${storeId}] Waiting for WordPress pod to become ready...`);
    await new Promise(r => setTimeout(r, checkInterval));
  }
  throw new Error("Timed out waiting for WordPress to become ready");
}

export async function provisionStore(
  storeId: string,
  domain: string
) {
  try {
    storeRepo.update(storeId, { status: "PROVISIONING" });

    // Check if namespace already exists (idempotency)
    try {
      await execAsync(`kubectl get namespace ${storeId}`);
      console.log(`[${storeId}] Namespace already exists, skipping creation`);
    } catch {
      console.log(`[${storeId}] Creating namespace...`);
      await execAsync(`kubectl create namespace ${storeId}`);
    }

    // Check if helm release already exists (idempotency)
    try {
      await execAsync(`helm status ${storeId} -n ${storeId}`);
      console.log(`[${storeId}] Helm release already exists, upgrading...`);
      await execAsync(
        `helm upgrade ${storeId} ../store-chart -n ${storeId} --set store.domain="${domain}" -f ../store-chart/values-local.yaml`
      );
    } catch {
      console.log(`[${storeId}] Installing helm release...`);
      await execAsync(
        `helm install ${storeId} ../store-chart -n ${storeId} --set store.domain="${domain}" -f ../store-chart/values-local.yaml`
      );
    }

    // Wait for WordPress pod to be ready before marking READY
    console.log(`[${storeId}] Waiting for store to become ready...`);
    await waitForReady(storeId);

    storeRepo.update(storeId, { status: "READY" });
    storeRepo.addEvent(storeId, "Store provisioned successfully");
    console.log(`[${storeId}] Store is READY at http://${domain}`);
  } catch (err: any) {
    console.error(`[${storeId}] Provisioning failed:`, err.message);
    storeRepo.update(storeId, {
      status: "FAILED",
      error: err.message?.substring(0, 200)
    });
    storeRepo.addEvent(storeId, `Provisioning failed: ${err.message?.substring(0, 100)}`);
  }
}

export async function deleteStoreResources(storeId: string) {
  try {
    storeRepo.update(storeId, { status: "DELETING" });
    storeRepo.addEvent(storeId, "Store deletion started");

    try {
      await execAsync(`helm uninstall ${storeId} -n ${storeId}`);
      console.log(`[${storeId}] Helm release uninstalled`);
    } catch (err: any) {
      console.warn(`[${storeId}] Helm uninstall warning:`, err.message);
    }

    try {
      await execAsync(`kubectl delete namespace ${storeId} --timeout=60s`);
      console.log(`[${storeId}] Namespace deleted`);
    } catch (err: any) {
      console.warn(`[${storeId}] Namespace delete warning:`, err.message);
    }

    storeRepo.remove(storeId);
    console.log(`[${storeId}] Store fully deleted`);
  } catch (err: any) {
    console.error(`[${storeId}] Deletion failed:`, err.message);
    storeRepo.update(storeId, {
      status: "FAILED",
      error: "Failed during cleanup: " + err.message?.substring(0, 100)
    });
  }
}
