import { NextResponse } from "next/server";
import { getPythonApiUrl } from "@/lib/server/pythonApi";

export async function GET() {
  try {
    const apiUrl = getPythonApiUrl({ endpoint: "mirapoems" });

    const response = await fetch(apiUrl, {
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          error: "Failed to load poems from Python API",
        },
        {
          status: response.status,
        }
      );
    }

    const poems = await response.json();

    return NextResponse.json(poems);
  } catch (error) {
    console.error("Error loading poems:", error);

    return NextResponse.json(
      {
        error: "Failed to load poems",
      },
      {
        status: 500,
      }
    );
  }
}