import { describe, it, jest, expect } from "@jest/globals";
import { type Request, type Response, type NextFunction } from "express";
import validateFolderId from "../../middleware/validate-folder-id.ts";

describe("validateFolderId", () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNextFunction: NextFunction = jest.fn();

  it("calls next() when missing folder ID", () => {
    mockRequest = { params: {} };
    mockResponse = {};
    mockNextFunction = jest.fn();

    validateFolderId(
      mockRequest as Request,
      mockResponse as Response,
      mockNextFunction,
    );

    expect(mockNextFunction).toHaveBeenCalled();
  });
  it("calls next() when folder ID is valid", () => {
    mockRequest = { params: { folderId: "4" } };
    mockResponse = {};
    mockNextFunction = jest.fn();

    validateFolderId(
      mockRequest as Request,
      mockResponse as Response,
      mockNextFunction,
    );

    expect(mockNextFunction).toHaveBeenCalled();
  });
  it("calls next() when folder ID is at Prisma's Int upper limit", () => {
    mockRequest = { params: { folderId: "2147483647" } };
    mockResponse = {};
    mockNextFunction = jest.fn();

    validateFolderId(
      mockRequest as Request,
      mockResponse as Response,
      mockNextFunction,
    );

    expect(mockNextFunction).toHaveBeenCalledTimes(1);
  });
  it("returns 400 and does not call next() when the folder ID contains non-digits", () => {
    mockRequest = { params: { folderId: "ab4" } };
    mockResponse = {
      status: jest.fn(
        (_code: number) =>
          ({ send: jest.fn() as unknown as Response["send"] }) as Response,
      ),
    };
    mockNextFunction = jest.fn();

    validateFolderId(
      mockRequest as Request,
      mockResponse as Response,
      mockNextFunction,
    );

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockNextFunction).not.toHaveBeenCalled();
  });
  it("returns 400 and does not call next() when the folder ID is 0", () => {
    mockRequest = { params: { folderId: "0" } };
    mockResponse = {
      status: jest.fn(
        (_code: number) =>
          ({ send: jest.fn() as unknown as Response["send"] }) as Response,
      ),
    };
    mockNextFunction = jest.fn();

    validateFolderId(
      mockRequest as Request,
      mockResponse as Response,
      mockNextFunction,
    );

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockNextFunction).not.toHaveBeenCalled();
  });
  it("returns 400 and does not call next() when the folder ID exceeds Prisma's Int range", () => {
    mockRequest = { params: { folderId: "2147483648" } };
    mockResponse = {
      status: jest.fn(
        (_code: number) =>
          ({ send: jest.fn() as unknown as Response["send"] }) as Response,
      ),
    };
    mockNextFunction = jest.fn();

    validateFolderId(
      mockRequest as Request,
      mockResponse as Response,
      mockNextFunction,
    );

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockNextFunction).not.toHaveBeenCalled();
  });
});
