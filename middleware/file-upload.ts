import {
  type Request,
  type Response,
  type NextFunction,
  type RequestHandler,
} from "express";
import { fileTypeFromFile } from "file-type";
import { readFile, unlink } from "node:fs/promises";

const allowedTextTypes = new Set([
  "text/plain",
  "text/csv",
  "application/json",
]);

const allowedBinaryTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

async function rejectUpload(filePath: string, res: Response) {
  await unlink(filePath);
  return res.status(415).send("Unsupported or invalid file contents.");
}

const validateUploadedFile: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const file = req.file;
  if (!file) {
    return res.status(400).send("No acceptable file was uploaded.");
  }

  if (Buffer.byteLength(file.originalname, "utf8") > 255) {
    await unlink(file.path);
    return res.status(400).send("Filename is too long.");
  }

  try {
    const detected = await fileTypeFromFile(file.path);

    if (allowedBinaryTypes.has(file.mimetype)) {
      if (!detected || detected.mime !== file.mimetype) {
        return await rejectUpload(file.path, res);
      }

      file.mimetype = detected.mime;
      return next();
    }

    if (allowedTextTypes.has(file.mimetype)) {
      // `fileTypeFromFile` detects binary formats only
      if (detected) {
        return await rejectUpload(file.path, res);
      }

      const contents = await readFile(file.path);
      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(contents);
      } catch {
        return await rejectUpload(file.path, res);
      }

      if (file.mimetype === "application/json") {
        try {
          JSON.parse(text);
        } catch {
          return await rejectUpload(file.path, res);
        }
      }

      return next();
    }

    return await rejectUpload(file.path, res);
  } catch (error) {
    try {
      await unlink(file.path);
    } catch (cleanupError) {
      return next(
        new AggregateError(
          [error, cleanupError],
          "File inspection failed and temporary upload cleanup failed.",
        ),
      );
    }
    next(error);
  }
};

export default validateUploadedFile;
