import { NextResponse } from "next/server";
import {
  getAllPoemEntries,
  getPoemsInFolder,
  POETRY_FOLDERS,
  type PoetryFolder,
} from "@/lib/server/poetryContent";

function isPoetryFolder(value: string | null): value is PoetryFolder {
  return POETRY_FOLDERS.some((folder) => folder === value);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");

    // ✅ CASE 1: ALL poems
    if (key === "all") {
      const poemsMap: Record<string, string> = {};
      const poems = await getAllPoemEntries();

      for (const poem of poems) {
        poemsMap[`${poem.folder} – ${poem.title}`] = poem.content;
      }

      return NextResponse.json({
        success: true,
        key: "all",
        total: poems.length,
        poems: poemsMap,
      });
    }

    if (!isPoetryFolder(key)) {
      return NextResponse.json(
        { error: "Unknown poetry collection." },
        { status: 400 }
      );
    }

    const poemsMap: Record<string, string> = {};
    const poems = await getPoemsInFolder(key);
    for (const poem of poems) poemsMap[poem.title] = poem.content;

    return NextResponse.json({
      success: true,
      key,
      total: Object.keys(poemsMap).length,
      poems: poemsMap,
    });
  } catch (error) {
    console.error("Error loading poems:", error);
    return NextResponse.json(
      { error: "Failed to load poems" },
      { status: 500 }
    );
  }
}