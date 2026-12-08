import { NextRequest } from "next/server";
import { crudHandlers } from "@/lib/crud";

const h = crudHandlers("receipts", ["project_id","project_name","vendor","category","amount","tax","receipt_date","status","notes"]);
export const GET = () => h.list();
export const POST = (req: NextRequest) => h.create(req);
