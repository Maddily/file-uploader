import { type Request, type Response, type NextFunction } from "express";

function validateFolderId(req: Request, res: Response, next: NextFunction) {
  const { folderId: folderIdParam } = req.params;
  let folderId: number | null = null;

  if (folderIdParam) {
    let unparsedFolderId: string | null = "";
    if (Array.isArray(folderIdParam)) {
      unparsedFolderId = folderIdParam[0] ? folderIdParam[0] : null;
    } else {
      unparsedFolderId = folderIdParam;
    }

    // Check if the folderId param contains numbers only
    if (unparsedFolderId && /^[1-9]\d*$/.test(unparsedFolderId)) {
      folderId = parseInt(unparsedFolderId);
    } else if (unparsedFolderId) {
      return res.status(400).send("Folder id must be a number.");
    }

    // Validate the folder id is in Prisma's Int range
    const PRISMA_MAX_INT = 2147483647;
    if (folderId && folderId > PRISMA_MAX_INT) {
      return res
        .status(400)
        .send(`Folder id must be between 1 and ${PRISMA_MAX_INT}`);
    }
  }

  next();
}

export default validateFolderId;
