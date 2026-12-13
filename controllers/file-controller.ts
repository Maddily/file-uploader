import prismaClient from "../prisma/client.ts";
import { type Request, type Response } from "express";
import { deleteFile, storeFile } from "../services/file-storage.ts";
import { unlink } from "node:fs/promises";

async function upload(req: Request, res: Response) {
  const file = req.file;
  const userId = req.user?.id;
  let objectKey: string | undefined;
  let databaseCommitted = false;

  try {
    if (!file) {
      res.status(400).send("No file was uploaded.");
      return;
    }

    if (!userId) {
      res.status(401).send("The user is not authenticated.");
      return;
    }

    const localPath = file.path;
    const contentType = file.mimetype;
    const folderId = req.params.folderId ? Number(req.params.folderId) : null;

    // The case when the file is uploaded inside a folder
    let updateFolderSize;
    if (folderId) {
      // Verify the folder belongs to the authenticated user
      const folder = await prismaClient.folder.findFirst({
        where: { id: folderId, userId },
      });

      if (!folder) return res.status(404).send("The folder doesn't exist.");

      // Update the folder size
      updateFolderSize = prismaClient.folder.update({
        where: { id: folderId },
        data: { size: { increment: BigInt(file.size) } },
      });
    }

    const storedFileData = await storeFile(localPath, contentType, userId);
    objectKey = storedFileData.path;

    // Add file data to DB and associate with user
    const uploadfile = prismaClient.file.create({
      data: {
        name: file.originalname,
        size: file.size,
        objectKey,
        userId,
        folderId,
      },
    });

    if (updateFolderSize) {
      await prismaClient.$transaction([uploadfile, updateFolderSize]);
    } else {
      await prismaClient.$transaction([uploadfile]);
    }
    databaseCommitted = true;

    res.status(201).send("The file is uploaded successfully.");
  } catch (error) {
    console.error("File upload failed", { error });

    if (objectKey && !databaseCommitted) {
      try {
        await deleteFile(objectKey);
      } catch (cleanupError) {
        console.error("File upload failed and cloud cleanup failed", {
          error,
          cleanupError,
          objectKey,
        });
      }
    }

    res.status(500).send("Something went wrong. Try again.");
  } finally {
    if (file) {
      try {
        await unlink(file.path);
      } catch (cleanupError) {
        console.error("Failed to remove temporary upload", {
          cleanupError,
          path: file.path,
        });
      }
    }
  }
}

export { upload };
