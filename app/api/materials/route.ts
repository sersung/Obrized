import { NextRequest } from "next/server";
import { crudHandlers } from "@/lib/crud";

// Lançamento manual: disponível em TODOS os planos (inclusive Free).
const h = crudHandlers("material_lists", ["project_id","project_name","title","status","items","total","notes"]);
export const GET = () => h.list();
export const POST = (req: NextRequest) => h.create(req);
