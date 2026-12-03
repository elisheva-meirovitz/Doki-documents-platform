import { createLogger, format, transports } from "winston";
import config from "config";

export const logger = createLogger({
    level: config.get<string>("log.level"),
    format: format.combine(
        format.timestamp(),
        format.errors({
            stack: true
        }),
        format.json()
    ),
    transports: [
        new transports.Console(),
        new transports.File({
            filename: config.get<string>("log.filename")
        })
    ]
});