import fs from "fs";
import os from "os";
import path from "path";

// Cada arquivo de teste roda com um banco SQLite novo em um diretório temporário.
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_KEY;
delete process.env.EMAIL_HOST;
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "buildrai-test-")));
