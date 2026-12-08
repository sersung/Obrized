import { NextRequest } from "next/server";
import { crudHandlers } from "@/lib/crud";

const h = crudHandlers("material_lists", ["project_id","project_name","title","status","items","total","notes"]);
type Ctx = { params: Promise<{ id: string }> };
export const PATCH = (req: NextRequest, ctx: Ctx) => h.update(req, ctx);
export const DELETE = (req: NextRequest, ctx: Ctx) => h.remove(req, ctx);
