import { beforeEach, describe, it, jest, expect } from "@jest/globals";
import { type Request, type Response, type NextFunction } from "express";

jest.unstable_mockModule("node:fs/promises", () => ({
  unlink: jest.fn(),
  readFile: jest.fn(),
}));

jest.unstable_mockModule("file-type", () => ({
  fileTypeFromFile: jest.fn(),
}));

const { fileTypeFromFile } = await import("file-type");
const { readFile, unlink } = await import("node:fs/promises");
const { default: validateUploadedFile } =
  await import("../../middleware/file-upload.ts");

function createRequest(file?: Partial<Express.Multer.File>): Request {
  return { file } as Request;
}

function createResponse(): Response {
  const response = {
    status: jest.fn(),
    send: jest.fn(),
  };
  response.status.mockReturnValue(response as unknown as Response);
  return response as unknown as Response;
}

describe("validateUploadedFile", () => {
  let response: Response;
  let next: NextFunction;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(unlink).mockResolvedValue(undefined as never);
    jest
      .mocked(readFile)
      .mockResolvedValue(Buffer.from("file content") as never);
    jest
      .mocked(fileTypeFromFile)
      .mockResolvedValue({ ext: "png", mime: "image/png" } as never);
    response = createResponse();
    next = jest.fn();
  });

  it("rejects a request without a file", async () => {
    await validateUploadedFile(createRequest(), response, next);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects and removes a file whose UTF-8 filename exceeds 255 bytes", async () => {
    const filePath = "temporary-upload";
    const request = createRequest({
      originalname: `${"a".repeat(256)}.txt`,
      path: filePath,
    });

    await validateUploadedFile(request, response, next);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(unlink).toHaveBeenCalledWith(filePath);
    expect(next).not.toHaveBeenCalled();
  });

  it.each([
    ["unrecognized binary contents", undefined],
    [
      "a signature that disagrees with the declared MIME type",
      {
        ext: "png",
        mime: "image/png",
      },
    ],
  ])("rejects and removes binary uploads with %s", async (_case, detected) => {
    jest.mocked(fileTypeFromFile).mockResolvedValueOnce(detected as never);
    const filePath = "temporary-upload";
    const request = createRequest({
      originalname: "image.jpg",
      mimetype: "image/jpeg",
      path: filePath,
    });

    await validateUploadedFile(request, response, next);

    expect(response.status).toHaveBeenCalledWith(415);
    expect(unlink).toHaveBeenCalledWith(filePath);
    expect(next).not.toHaveBeenCalled();
  });

  it("accepts a binary upload when its signature matches its MIME type", async () => {
    const request = createRequest({
      originalname: "image.png",
      mimetype: "image/png",
      path: "temporary-upload",
    });

    await validateUploadedFile(request, response, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(unlink).not.toHaveBeenCalled();
  });

  it("rejects text-declared uploads containing detectable binary data", async () => {
    const request = createRequest({
      originalname: "notes.txt",
      mimetype: "text/plain",
      path: "temporary-upload",
    });

    await validateUploadedFile(request, response, next);

    expect(response.status).toHaveBeenCalledWith(415);
    expect(unlink).toHaveBeenCalledWith("temporary-upload");
    expect(next).not.toHaveBeenCalled();
  });

  it.each(["text/plain", "text/csv"])(
    "accepts valid UTF-8 content declared as %s",
    async (mimetype) => {
      jest.mocked(fileTypeFromFile).mockResolvedValueOnce(undefined as never);
      jest
        .mocked(readFile)
        .mockResolvedValueOnce(
          Buffer.from("plain text,with values", "utf8") as never,
        );
      const request = createRequest({
        originalname: "document",
        mimetype,
        path: "temporary-upload",
      });

      await validateUploadedFile(request, response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(unlink).not.toHaveBeenCalled();
    },
  );

  it("rejects text content that is not valid UTF-8", async () => {
    jest.mocked(fileTypeFromFile).mockResolvedValueOnce(undefined as never);
    jest.mocked(readFile).mockResolvedValueOnce(Buffer.from([0xff]) as never);
    const request = createRequest({
      originalname: "document.txt",
      mimetype: "text/plain",
      path: "temporary-upload",
    });

    await validateUploadedFile(request, response, next);

    expect(response.status).toHaveBeenCalledWith(415);
    expect(unlink).toHaveBeenCalledWith("temporary-upload");
    expect(next).not.toHaveBeenCalled();
  });

  it.each([
    ["valid JSON", '{"valid":true}', true],
    ["invalid JSON", "{invalid json", false],
  ])("handles %s content", async (_description, content, isValid) => {
    jest.mocked(fileTypeFromFile).mockResolvedValue(undefined as never);
    jest.mocked(readFile).mockResolvedValueOnce(Buffer.from(content) as never);
    const request = createRequest({
      originalname: "document.json",
      mimetype: "application/json",
      path: "temporary-upload",
    });

    await validateUploadedFile(request, response, next);

    if (isValid) {
      expect(next).toHaveBeenCalledTimes(1);
      expect(unlink).not.toHaveBeenCalled();
    } else {
      expect(response.status).toHaveBeenCalledWith(415);
      expect(unlink).toHaveBeenCalledWith("temporary-upload");
      expect(next).not.toHaveBeenCalled();
    }
  });

  it("rejects an unsupported MIME type and removes the temporary file", async () => {
    const request = createRequest({
      originalname: "page.html",
      mimetype: "text/html",
      path: "temporary-upload",
    });

    await validateUploadedFile(request, response, next);

    expect(response.status).toHaveBeenCalledWith(415);
    expect(unlink).toHaveBeenCalledWith("temporary-upload");
    expect(next).not.toHaveBeenCalled();
  });

  it("removes the temporary file and forwards inspection errors", async () => {
    const error = new Error("signature inspection failed");
    jest.mocked(fileTypeFromFile).mockRejectedValueOnce(error as never);
    const request = createRequest({
      originalname: "image.png",
      mimetype: "image/png",
      path: "temporary-upload",
    });

    await validateUploadedFile(request, response, next);

    expect(unlink).toHaveBeenCalledWith("temporary-upload");
    expect(next).toHaveBeenCalledWith(error);
  });
});
