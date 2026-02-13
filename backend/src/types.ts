export type StoreStatus =
  | "REQUESTED"
  | "PROVISIONING"
  | "READY"
  | "FAILED"
  | "DELETING";

export type StoreType = "woocommerce" | "medusa";

export interface StoreEvent {
  timestamp: string;
  message: string;
}

export interface Store {
  id: string;
  type: StoreType;
  status: StoreStatus;
  domain: string;
  createdAt: string;
  error?: string;
  events?: StoreEvent[];
}
