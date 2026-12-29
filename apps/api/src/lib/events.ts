import { EventEmitter } from "node:events";

export interface QueueEventPayload {
  doctorId: string;
  branchId: string;
  queueDate: string;
  type: "QUEUE_UPDATED" | "APPOINTMENT_BOOKED" | "APPOINTMENT_CANCELLED";
  timestamp: string;
}

class CareFlowEventBus extends EventEmitter {
  emitQueueEvent(payload: QueueEventPayload): void {
    this.emit("queue", payload);
  }

  onQueueEvent(listener: (payload: QueueEventPayload) => void): () => void {
    this.on("queue", listener);
    return () => {
      this.off("queue", listener);
    };
  }
}

export const eventBus = new CareFlowEventBus();
eventBus.setMaxListeners(200);
