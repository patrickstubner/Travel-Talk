import { contentReport, formatContentReport } from '../src/content/report'

const report = contentReport()
process.stdout.write(`${formatContentReport(report)}\n`)
if (!report.ok) process.exitCode = 1
