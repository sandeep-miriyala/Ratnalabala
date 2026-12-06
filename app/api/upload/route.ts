import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";
import { processFile } from "@/lib/processFile";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;

export async function POST(req: Request) {
  let tempPath: string | undefined;
  try {
    const contentLength = Number(req.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
      return NextResponse.json({ error: "ఫైల్ పరిమాణం 4 MB కంటే తక్కువగా ఉండాలి." }, { status: 413 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file uploaded" },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "ఫైల్ పరిమాణం 1 byte నుంచి 4 MB వరకు ఉండాలి." },
        { status: file.size > MAX_UPLOAD_BYTES ? 413 : 400 }
      );
    }

    tempPath = path.join(
      /* turbopackIgnore: true */ os.tmpdir(),
      `ratnalabala-upload-${randomUUID()}`
    );

    await fs.writeFile(tempPath, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
    const result = await processFile(tempPath);

    return NextResponse.json(result);
  } catch (err) {
    console.error("API upload failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unknown server error",
      },
      { status: 500 }
    );
  } finally {
    if (tempPath) {
      try {
        await fs.rm(tempPath, { force: true });
      } catch (cleanupError) {
        console.error("API upload temporary-file cleanup failed:", cleanupError);
      }
    }
  }
}
