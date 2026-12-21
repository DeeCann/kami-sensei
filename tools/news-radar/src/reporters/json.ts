import fs from "node:fs";
import path from "node:path";
import { DailyReport } from "../types.js";

export function writeJsonReport(report: DailyReport, reportDirAbs: string): string {
  fs.mkdirSync(reportDirAbs, { recursive: true });
  const filePath = path.join(reportDirAbs, "report.json");
  fs.writeFileSync(filePath, JSON.stringify(report, null, 2), "utf-8");
  return filePath;
}
