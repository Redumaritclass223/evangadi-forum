import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  BlobNotFoundError,
  del,
  get,
  put,
} from "@vercel/blob";
import { NotFoundError } from "../../../utils/errors/index.js";
import { UPLOADS_ROOT } from "../config/rag.upload.config.js";

const BLOB_STORAGE_PREFIX = "blob:";

function usesBlobStorage() {
  return (
    process.env.VERCEL === "1" ||
    Boolean(
      process.env.BLOB_STORE_ID ||
        process.env.VERCEL_OIDC_TOKEN ||
        process.env.BLOB_READ_WRITE_TOKEN,
    )
  );
}

function getLocalPath(storagePath) {
  const absolutePath = path.resolve(UPLOADS_ROOT, storagePath);
  if (!absolutePath.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new NotFoundError("Document file not found");
  }
  return absolutePath;
}

export async function storeUploadedPdf({ userId, file }) {
  const fileName = `${Date.now()}-${randomBytes(6).toString("hex")}.pdf`;

  if (usesBlobStorage()) {
    const blob = await put(`documents/${userId}/${fileName}`, file.buffer, {
      access: "private",
      contentType: "application/pdf",
    });
    return `${BLOB_STORAGE_PREFIX}${blob.pathname}`;
  }

  const storagePath = `${userId}/${fileName}`;
  const absolutePath = getLocalPath(storagePath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, file.buffer, { flag: "wx" });
  return storagePath;
}

export async function readStoredPdf(storagePath) {
  if (storagePath.startsWith(BLOB_STORAGE_PREFIX)) {
    const pathname = storagePath.slice(BLOB_STORAGE_PREFIX.length);
    if (!pathname) {
      throw new NotFoundError("Document file not found");
    }

    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) {
      throw new NotFoundError("Document file not found");
    }
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }

  try {
    return await fs.readFile(getLocalPath(storagePath));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new NotFoundError("Document file not found");
    }
    throw error;
  }
}

export async function deleteStoredPdf(storagePath) {
  if (storagePath.startsWith(BLOB_STORAGE_PREFIX)) {
    const pathname = storagePath.slice(BLOB_STORAGE_PREFIX.length);
    if (!pathname) {
      throw new NotFoundError("Document file not found");
    }

    try {
      await del(pathname, { access: "private" });
    } catch (error) {
      if (!(error instanceof BlobNotFoundError)) {
        throw error;
      }
    }
    return;
  }

  try {
    await fs.unlink(getLocalPath(storagePath));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}
