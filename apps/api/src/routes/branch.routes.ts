import { Router, type Router as ExpressRouter } from "express";
import { listBranchesController } from "../controllers/branch.controller";

export const branchRouter: ExpressRouter = Router();

branchRouter.get("/", listBranchesController);
