import type { RequestHandler } from "express";
import { listBranches } from "../services/branch.service";

export const listBranchesController: RequestHandler = async (_req, res, next) => {
  try {
    const branches = await listBranches();
    res.status(200).json({ success: true, data: branches });
  } catch (error) {
    next(error);
  }
};
