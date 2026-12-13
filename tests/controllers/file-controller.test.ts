import {
  beforeEach,
  afterEach,
  describe,
  it,
  jest,
  expect,
} from "@jest/globals";
import { type Request, type Response } from "express";

jest.unstable_mockModule("node:fs/promises", () => ({
  unlink: jest.fn(),
}));

jest.unstable_mockModule("../../services/file-storage.ts", () => ({
  storeFile: jest.fn(),
  deleteFile: jest.fn(),
}));

const prismaClientMock = {
  file: {
    create: jest.fn(),
  },
  folder: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  $transaction: jest.fn(),
};

jest.unstable_mockModule("../../prisma/client.ts", () => ({
  default: prismaClientMock,
}));

const { unlink } = await import("node:fs/promises");
const { storeFile, deleteFile } =
  await import("../../services/file-storage.ts");
const { upload } = await import("../../controllers/file-controller.ts");

function createRequest(overrides: Partial<Request> = {}): Request {
  return {
    user: { id: 1 },
    file: {
      originalname: "report.txt",
      path: "temporary-upload",
      mimetype: "text/plain",
      size: 40,
    } as Express.Multer.File,
    params: { folderId: "4" },
    ...overrides,
  } as Request;
}

function createResponse(): Response {
  const response = {
    status: jest.fn(),
    send: jest.fn(),
  };
  response.status.mockReturnValue(response as unknown as Response);
  return response as unknown as Response;
}

describe("upload", () => {
  let response: Response;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(unlink).mockResolvedValue(undefined as never);
    jest.mocked(storeFile).mockResolvedValue({ path: "object-key" } as never);
    jest.mocked(deleteFile).mockResolvedValue(undefined as never);
    jest
      .mocked(prismaClientMock.folder.findFirst)
      .mockResolvedValue({ id: 4, userId: 1 } as never);
    jest
      .mocked(prismaClientMock.folder.update)
      .mockReturnValue({ data: "folder update" } as never);
    jest
      .mocked(prismaClientMock.file.create)
      .mockReturnValue({ data: "file create" } as never);
    jest
      .mocked(prismaClientMock.$transaction)
      .mockResolvedValue(undefined as never);
    response = createResponse();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns 400 without processing when no file was uploaded", async () => {
    await upload(createRequest({ file: undefined }), response);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(storeFile).not.toHaveBeenCalled();
    expect(prismaClientMock.file.create).not.toHaveBeenCalled();
  });

  it("returns 401 without processing when the user is unauthenticated", async () => {
    await upload(createRequest({ user: undefined }), response);

    expect(response.status).toHaveBeenCalledWith(401);
    expect(storeFile).not.toHaveBeenCalled();
    expect(prismaClientMock.file.create).not.toHaveBeenCalled();
  });

  it("does not store a file when the folder is missing or belongs to another user", async () => {
    jest
      .mocked(prismaClientMock.folder.findFirst)
      .mockResolvedValueOnce(null as never);

    await upload(createRequest(), response);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(storeFile).not.toHaveBeenCalled();
    expect(prismaClientMock.file.create).not.toHaveBeenCalled();
  });

  it("stores the file and atomically creates its record and increments its folder size", async () => {
    const request = createRequest();

    await upload(request, response);

    expect(storeFile).toHaveBeenCalledWith("temporary-upload", "text/plain", 1);
    expect(prismaClientMock.file.create).toHaveBeenCalledWith({
      data: {
        name: "report.txt",
        size: 40,
        objectKey: "object-key",
        userId: 1,
        folderId: 4,
      },
    });
    expect(prismaClientMock.folder.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { size: { increment: 40n } },
    });
    expect(prismaClientMock.$transaction).toHaveBeenCalledWith([
      { data: "file create" },
      { data: "folder update" },
    ]);
    expect(response.status).toHaveBeenCalledWith(201);
  });

  it("stores an unfiled upload without looking up or updating a folder", async () => {
    await upload(createRequest({ params: {} }), response);

    expect(prismaClientMock.folder.findFirst).not.toHaveBeenCalled();
    expect(prismaClientMock.folder.update).not.toHaveBeenCalled();
    expect(prismaClientMock.file.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ folderId: null }),
    });
    expect(prismaClientMock.$transaction).toHaveBeenCalledWith([
      { data: "file create" },
    ]);
    expect(response.status).toHaveBeenCalledWith(201);
  });

  it("deletes the cloud object and returns 500 when the database transaction fails", async () => {
    jest
      .mocked(prismaClientMock.$transaction)
      .mockRejectedValueOnce(new Error("database failure") as never);
    jest.spyOn(console, "error").mockImplementation(() => {});

    await upload(createRequest(), response);

    expect(deleteFile).toHaveBeenCalledWith("object-key");
    expect(response.status).toHaveBeenCalledWith(500);
  });

  it("does not attempt cloud deletion when the cloud upload itself fails", async () => {
    jest
      .mocked(storeFile)
      .mockRejectedValueOnce(new Error("storage failure") as never);
    jest.spyOn(console, "error").mockImplementation(() => {});

    await upload(createRequest(), response);

    expect(deleteFile).not.toHaveBeenCalled();
    expect(prismaClientMock.file.create).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(500);
  });

  it.each(["success", "failure"])(
    "removes the temporary file after upload %s",
    async (result) => {
      if (result === "failure") {
        jest
          .mocked(prismaClientMock.$transaction)
          .mockRejectedValueOnce(new Error("database failure") as never);
      }
      jest.spyOn(console, "error").mockImplementation(() => {});

      await upload(createRequest(), response);

      expect(unlink).toHaveBeenCalledWith("temporary-upload");
    },
  );
});
