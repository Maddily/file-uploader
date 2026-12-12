import { tmpdir } from "node:os";
import path from "node:path";
import { Router } from "express";
import { checkAuthenticated } from "../middleware/auth.ts";
import { upload } from "../controllers/file-controller.ts";
import multer from "multer";
import validateUploadedFile from "../middleware/file-upload.ts";
import validateFolderId from "../middleware/validate-folder-id.ts";

const uploadDirectory = path.join(tmpdir(), "file-uploader");

const limits = {
  fieldNameSize: 100,
  fileSize: 5 * 1000 * 1000,
  files: 1,
  fields: 0,
};

const uploadFile = multer({ dest: uploadDirectory, limits });

const fileRouter = Router();

fileRouter.post(
  "/upload/:folderId",
  checkAuthenticated,
  validateFolderId,
  uploadFile.single("file"),
  validateUploadedFile,
  upload,
);

fileRouter.post(
  "/upload",
  checkAuthenticated,
  validateFolderId,
  uploadFile.single("file"),
  validateUploadedFile,
  upload,
);

export default fileRouter;
