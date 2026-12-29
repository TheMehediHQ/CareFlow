import type { RequestHandler } from "express";
import { eventBus } from "../lib/events";
import { getQueueBoard, updateQueueStatus } from "../services/queue.service";

export const getQueueBoardController: RequestHandler = async (req, res, next) => {
  try {
    const board = await getQueueBoard({
      doctorId: req.query.doctorId as string | undefined,
      branchId: req.query.branchId as string | undefined,
      date: req.query.date as string | undefined,
    });
    res.status(200).json({ success: true, data: board });
  } catch (error) {
    next(error);
  }
};

export const updateQueueStatusController: RequestHandler = async (req, res, next) => {
  try {
    const updated = await updateQueueStatus(req.user!, String(req.params.id), req.body, req.ip);
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * Server-Sent Events endpoint pushing live queue updates without client polling.
 */
export const queueStreamController: RequestHandler = async (req, res) => {
  const doctorId = req.query.doctorId as string | undefined;
  const branchId = req.query.branchId as string | undefined;
  const date = req.query.date as string | undefined;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendSnapshot = async () => {
    try {
      const board = await getQueueBoard({ doctorId, branchId, date });
      res.write(`event: queue\ndata: ${JSON.stringify(board)}\n\n`);
    } catch {
      // Ignore transient snapshot failures on closing connections
    }
  };

  await sendSnapshot();

  const unsubscribe = eventBus.onQueueEvent((event) => {
    if (doctorId && event.doctorId !== doctorId) return;
    if (branchId && event.branchId !== branchId) return;
    if (date && event.queueDate !== date) return;
    void sendSnapshot();
  });

  const heartbeat = setInterval(() => {
    res.write(": heartbeat\n\n");
  }, 25_000);

  req.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
    res.end();
  });
};
