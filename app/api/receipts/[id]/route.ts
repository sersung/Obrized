import { NextRequest } from "next/server";
import { crudHandlers } from "@/lib/crud";

const h = crudHandlers("receipts", ["project_id","project_name","vendor","category","amount","tax","receipt_date","status","notes"]);
type Ctx = { params: Promise<{ id: string }> };
export const PATCH = (req: NextRequest, ctx: Ctx) => h.update(req, ctx);
export const DELETE = (req: NextRequest, ctx: Ctx) => h.remove(req, ctx);
