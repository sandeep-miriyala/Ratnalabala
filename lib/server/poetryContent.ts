import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import pLimit from "p-limit";
import { POETRY_COLLECTIONS, type PoetryKey } from "@/types/poetry";

export const POETRY_FOLDERS: readonly PoetryKey[] = POETRY_COLLECTIONS.map(({ key }) => key);
export type PoetryFolder = PoetryKey;

export type PoemEntry = {
  folder: PoetryFolder;
  title: string;
  content: string;
};

let allEntriesPromise: Promise<PoemEntry[]> | undefined;

export async function getAllPoemEntries(): Promise<PoemEntry[]> {
  if (!allEntriesPromise) {
    allEntriesPromise = readAllPoemEntries().catch((error: unknown) => {
      allEntriesPromise = undefined;
      throw error;
    });
  }

  return allEntriesPromise;
}

export async function getPoemsInFolder(folder: PoetryFolder): Promise<PoemEntry[]> {
  if (!POETRY_FOLDERS.some((allowedFolder) => allowedFolder === folder)) {
    throw new Error("Unknown poetry collection.");
  }

  return (await getAllPoemEntries()).filter((poem) => poem.folder === folder);
}

async function readAllPoemEntries(): Promise<PoemEntry[]> {
  const limit = pLimit(16);
  const collections = await Promise.all(
    POETRY_FOLDERS.map(async (folder) => {
      const directory = path.join(process.cwd(), "content", folder);
      const files = (await fs.readdir(directory))
        .filter((file) => file.endsWith(".md"))
        .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

      return Promise.all(
        files.map((file) => limit(async (): Promise<PoemEntry | null> => {
          const raw = await fs.readFile(path.join(directory, file), "utf8");
          const { data, content } = matter(raw);
          const title = String(data.title ?? "").trim();
          const text = content.trim();
          return title && text ? { folder, title, content: text } : null;
        }))
      );
    })
  );

  return collections.flat().filter((poem): poem is PoemEntry => poem !== null);
}
