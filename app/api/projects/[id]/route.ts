import { NextRequest } from "next/server";
import { crudHandlers } from "@/lib/crud";

const h = crudHandlers("projects", ["client_id","client_name","name","address","status","budget","start_date","end_date","progress","notes"]);
type Ctx = { params: Promise<{ id: string }> };
export const PATCH = (req: NextRequest, ctx: Ctx) => h.update(req, ctx);
export const DELETE = (req: NextRequest, ctx: Ctx) => h.remove(req, ctx);
