import { createHash } from "node:crypto";
import { constants, type Dirent } from "node:fs";
import { lstat, open, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { LOG_LEVELS, LOG_PAGE_SIZE, LOG_SERVICE } from "../../config/log-services.js";
import API_ERROR from "../../config/errors.js";
import utcLogDateSchema from "../../schemas/common/utc-log-date-schema.js";
import ApiError from "../../utils/error/api-error.js";
import type LogsService from "../logs-service.js";
import type { IndexedLogLine, IndexedLogRecordParams, LogFileSnapshot, LogLineIndexParams, LogsServiceDependencies, ParseLogRecordParams } from "../../types/log-records/default-logs-service.js";
import type { LogFileParams, LogPageParams, LogRecord, LogValue } from "../../types/log-records/logs-service.js";

/**
 * Default filesystem log reader
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultLogsService implements LogsService {
    private static readonly LEVELS: readonly string[] = Object.values(LOG_LEVELS);
    private readonly logDirectory: LogsServiceDependencies["logDirectory"];

    constructor({ logDirectory }: LogsServiceDependencies) {
        this.logDirectory = resolve(logDirectory);
    }

    async listLogDates() {
        const dates = await this.findLogDates();
        const hash = createHash("sha256");
        const availableDates: string[] = [];
        for (const date of dates) {
            try {
                const file = await lstat(this.getLogPath({ date }));
                if (file.isFile()) {
                    const { dev, ino, size, mtimeMs, ctimeMs } = file;
                    availableDates.push(date);
                    hash.update(`${date}:${dev}:${ino}:${size}:${mtimeMs}:${ctimeMs}\n`);
                }
            } catch (error) {
                if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
                    throw error;
                }
            }
        }

        return { dates: availableDates, version: hash.digest("hex") };
    }

    async readLogPage({ date, page = 1, level, knownVersion }: LogPageParams) {
        const logPath = this.getLogPath({ date });
        const directory = await lstat(dirname(logPath));
        if (!directory.isDirectory()) {
            DefaultLogsService.notFound();
        }

        const file = await open(logPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
        try {
            const snapshot = await file.stat();
            if (!snapshot.isFile()) {
                DefaultLogsService.notFound();
            }

            const { dev, ino, size, mtimeMs, ctimeMs } = snapshot;
            const version = createHash("sha256")
                .update(`${date}:${page}:${level ?? "all"}:${dev}:${ino}:${size}:${mtimeMs}:${ctimeMs}`)
                .digest("hex");
            if (knownVersion === version) {
                return null;
            }

            const logFile = { date };
            const matchingLines = await DefaultLogsService.indexMatchingLines({ file, size, logFile, level });
            const totalPages = Math.ceil(matchingLines.length / LOG_PAGE_SIZE);
            matchingLines.sort((first, second) => {
                return second.timestamp - first.timestamp || second.lineNumber - first.lineNumber;
            });
            const offset = (page - 1) * LOG_PAGE_SIZE;
            const pageLines = matchingLines.slice(offset, offset + LOG_PAGE_SIZE);
            const records: LogRecord[] = [];
            for (const line of pageLines) {
                records.push(await DefaultLogsService.readIndexedRecord({ file, line, logFile }));
            }

            return { records, totalPages, nextPage: page < totalPages ? page + 1 : null, version };
        } finally {
            await file.close();
        }
    }

    private async findLogDates(): Promise<string[]> {
        const directory = this.logDirectory;
        let months: Dirent[];
        try {
            months = await readdir(directory, { withFileTypes: true });
        } catch (error) {
            if (error instanceof Error && "code" in error && error.code === "ENOENT") {
                return [];
            }

            throw error;
        }

        const dates: string[] = [];
        for (const month of months) {
            const { name: monthName } = month;
            if (!month.isDirectory() || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthName)) {
                continue;
            }

            let files: Dirent[];
            try {
                files = await readdir(join(directory, monthName), { withFileTypes: true });
            } catch (error) {
                if (error instanceof Error && "code" in error && error.code === "ENOENT") {
                    continue;
                }

                throw error;
            }

            for (const file of files) {
                if (!file.isFile() || !file.name.endsWith(".log")) {
                    continue;
                }

                const date = file.name.slice(0, -4);
                if (date.slice(0, 7) === monthName && utcLogDateSchema.safeParse(date).success) {
                    dates.push(date);
                }
            }
        }

        return dates.sort().reverse();
    }

    private getLogPath({ date }: LogFileParams): string {
        if (!utcLogDateSchema.safeParse(date).success) {
            DefaultLogsService.notFound();
        }

        return join(this.logDirectory, date.slice(0, 7), `${date}.log`);
    }

    private static notFound(): never {
        throw new ApiError(404, API_ERROR.logsNotFound, "No se encontraron registros");
    }

    private static async indexMatchingLines({
        file,
        size,
        logFile,
        level
    }: LogLineIndexParams): Promise<IndexedLogLine[]> {
        const matchingLines: IndexedLogLine[] = [];
        let offset = 0;
        let lineNumber = 0;
        for await (const line of DefaultLogsService.readLogLines({ file, size })) {
            lineNumber += 1;
            const { timestamp, level: recordLevel } = DefaultLogsService.parseLogRecord({
                line: line.toString("utf8"),
                logFile,
                lineNumber
            });
            if (level === undefined || recordLevel === level) {
                matchingLines.push({
                    offset,
                    length: line.length,
                    lineNumber,
                    timestamp: Date.parse(timestamp),
                    level: recordLevel
                });
            }

            offset += line.length + 1;
        }

        return matchingLines;
    }

    private static async readIndexedRecord({ file, line, logFile }: IndexedLogRecordParams): Promise<LogRecord> {
        const { offset, length, lineNumber, timestamp, level } = line;
        const buffer = Buffer.alloc(length);
        let bytesRead = 0;
        while (bytesRead < length) {
            const { bytesRead: chunkSize } = await file.read(buffer, bytesRead, length - bytesRead, offset + bytesRead);
            if (chunkSize === 0) {
                throw new Error("Log file changed while reading the selected page");
            }

            bytesRead += chunkSize;
        }

        const record = DefaultLogsService.parseLogRecord({ line: buffer.toString("utf8"), logFile, lineNumber });
        if (Date.parse(record.timestamp) !== timestamp || record.level !== level) {
            throw new Error("Log file changed while reading the selected page");
        }

        return record;
    }

    private static async *readLogLines({ file, size }: Pick<LogFileSnapshot, "file" | "size">): AsyncGenerator<Buffer> {
        if (size === 0) {
            return;
        }

        const stream: AsyncIterable<Buffer> = file.createReadStream({ start: 0, end: size - 1, autoClose: false });
        let remainder: Buffer | undefined;
        for await (const chunk of stream) {
            const data = remainder ? Buffer.concat([remainder, chunk]) : chunk;
            let start = 0;
            let end = data.indexOf("\n");
            while (end !== -1) {
                yield data.subarray(start, end);
                start = end + 1;
                end = data.indexOf("\n", start);
            }

            remainder = start < data.length ? data.subarray(start) : undefined;
        }

        if (remainder) {
            yield remainder;
        }
    }

    private static parseLogRecord({
        line,
        logFile: { date },
        lineNumber
    }: ParseLogRecordParams): LogRecord {
        let record: LogValue;
        try {
            record = JSON.parse(line);
        } catch {
            throw new SyntaxError(`Invalid log JSON on ${date} at line ${lineNumber}`);
        }

        if (!DefaultLogsService.isLogRecord(record)) {
            throw new TypeError(`Invalid log record on ${date} at line ${lineNumber}`);
        }

        return record;
    }

    private static isLogRecord(record: LogValue): record is LogRecord {
        if (record === null || typeof record !== "object" || Array.isArray(record)) {
            return false;
        }

        const { timestamp, level, service, source, event, message, context, httpPath } = record;
        return (
            typeof timestamp === "string" &&
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|\+00:00)$/.test(timestamp) &&
            utcLogDateSchema.safeParse(timestamp.slice(0, 10)).success &&
            Number.isFinite(Date.parse(timestamp)) &&
            typeof level === "string" &&
            DefaultLogsService.LEVELS.includes(level) &&
            service === LOG_SERVICE &&
            typeof source === "string" &&
            typeof event === "string" &&
            typeof message === "string" &&
            (context === undefined || typeof context === "string") &&
            (httpPath === undefined || typeof httpPath === "string")
        );
    }
}
